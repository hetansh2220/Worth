import {
  Connection,
  Keypair,
  PublicKey,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
  ActivationType,
  BaseFeeMode,
  CollectFeeMode,
  DynamicBondingCurveClient,
  MigrationFeeOption,
  MigrationOption,
  TokenAuthorityOption,
  TokenDecimal,
  TokenType,
  buildCurveWithMarketCap,
  deriveDbcPoolAddress,
} from "@meteora-ag/dynamic-bonding-curve-sdk";
import bs58 from "bs58";
import BN from "bn.js";

import { createTokenMetadataUri } from "../pinata";

const DEFAULT_DEVNET_RPC_URL = "https://api.devnet.solana.com";
export const USDC_DEVNET = new PublicKey(
  "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU",
);

function getInitialPoolLiquidity() {
  const amount = process.env.INITIAL_POOL_LIQUIDITY_USDC ?? "1";
  const parsed = Number(amount);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error("INITIAL_POOL_LIQUIDITY_USDC must be a positive number");
  }
  return new BN(Math.round(parsed * 1_000_000));
}

type LaunchCreatorTokenParams = {
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  metadataUri?: string;
};

export type PrepareCreatorTokenLaunchParams = LaunchCreatorTokenParams & {
  payer: PublicKey;
};

function getConnection() {
  return new Connection(
    process.env.SOLANA_RPC_URL ?? DEFAULT_DEVNET_RPC_URL,
    "confirmed"
  );
}

async function getLaunchWallet() {
  const privateKey = process.env.WORTH_ADMIN_PRIVATE_KEY?.trim();
  if (privateKey) {
    try {
      const secret = privateKey.startsWith("[")
        ? Uint8Array.from(JSON.parse(privateKey) as number[])
        : bs58.decode(privateKey);
      return Keypair.fromSecretKey(secret);
    } catch {
      throw new Error("WORTH_ADMIN_PRIVATE_KEY is not a valid base58 or JSON-array secret key");
    }
  }

  const walletPath =
    process.env.TOKEN_LAUNCH_WALLET_PATH ??
    process.env.DEVNET_WALLET_PATH ??
    "./devnet-wallet.json";

  const walletFile = Bun.file(walletPath);
  const exists = await walletFile.exists();

  if (!exists) {
    throw new Error("Token launch wallet is not configured. Set WORTH_ADMIN_PRIVATE_KEY or TOKEN_LAUNCH_WALLET_PATH");
  }

  const walletSecret = await walletFile.json();

  return Keypair.fromSecretKey(Uint8Array.from(walletSecret));
}

let launchWalletAddressPromise: Promise<string> | null = null;

export function getLaunchWalletAddress() {
  launchWalletAddressPromise ??= getLaunchWallet().then((wallet) => wallet.publicKey.toBase58());
  return launchWalletAddressPromise;
}

function getCurveConfig() {
  return buildCurveWithMarketCap({
    token: {
      tokenType: TokenType.SPLToken,
      tokenBaseDecimal: TokenDecimal.SIX,
      tokenQuoteDecimal: TokenDecimal.NINE,
      tokenAuthorityOption: TokenAuthorityOption.Immutable,
      // Meteora uses this value as the displayed total token supply.
      totalTokenSupply: 100_000,
      leftover: 0,
    },

    fee: {
      baseFeeParams: {
        baseFeeMode: BaseFeeMode.FeeSchedulerLinear,
        feeSchedulerParam: {
          startingFeeBps: 100,
          endingFeeBps: 100,
          numberOfPeriod: 0,
          totalDuration: 0,
        },
      },
      dynamicFeeEnabled: true,
      collectFeeMode: CollectFeeMode.QuoteToken,
      creatorTradingFeePercentage: 50,
      poolCreationFee: 0,
      enableFirstSwapWithMinFee: false,
    },

    migration: {
      migrationOption: MigrationOption.MET_DAMM_V2,
      migrationFeeOption: MigrationFeeOption.FixedBps200,
      migrationFee: {
        feePercentage: 0,
        creatorFeePercentage: 0,
      },
    },

    liquidityDistribution: {
      partnerLiquidityPercentage: 50,
      partnerPermanentLockedLiquidityPercentage: 5,
      creatorLiquidityPercentage: 40,
      creatorPermanentLockedLiquidityPercentage: 5,
    },

    lockedVesting: {
      totalLockedVestingAmount: 0,
      numberOfVestingPeriod: 0,
      cliffUnlockAmount: 0,
      totalVestingDuration: 0,
      cliffDurationFromMigrationTime: 0,
    },

    activationType: ActivationType.Timestamp,
    initialMarketCap: 1,
    migrationMarketCap: 5,
  });
}

export async function prepareCreatorTokenLaunch({
  name, symbol, description, imageUrl, metadataUri, payer,
}: PrepareCreatorTokenLaunchParams) {
  const connection = getConnection();
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const config = Keypair.generate();
  const baseMint = Keypair.generate();
  const finalMetadata = metadataUri
    ? { imageUri: imageUrl, metadataUri }
    : await createTokenMetadataUri({ name, symbol, description, imageUrl });

  const createConfigTx = await client.partner.createConfig({
    config: config.publicKey,
    feeClaimer: payer,
    leftoverReceiver: payer,
    payer,
    quoteMint: USDC_DEVNET,
    ...getCurveConfig(),
  });
  createConfigTx.partialSign(config);

  const createPoolTx = await client.creator.createPoolWithFirstBuy({
    createPoolParam: {
      name, symbol, uri: finalMetadata.metadataUri, payer,
      poolCreator: payer, config: config.publicKey, baseMint: baseMint.publicKey,
    },
    firstBuyParam: {
      buyer: payer,
      buyAmount: getInitialPoolLiquidity(),
      minimumAmountOut: new BN(1),
      referralTokenAccount: null,
    },
  });
  createPoolTx.partialSign(baseMint);

  return {
    network: "devnet" as const,
    mintAddress: baseMint.publicKey.toBase58(),
    configAddress: config.publicKey.toBase58(),
    metadataUri: finalMetadata.metadataUri,
    createConfigTransaction: createConfigTx.serialize({ requireAllSignatures: false }).toString("base64"),
    createPoolTransaction: createPoolTx.serialize({ requireAllSignatures: false }).toString("base64"),
  };
}

async function waitForPool(
  client: DynamicBondingCurveClient,
  baseMint: PublicKey,
  derivedPoolAddress: PublicKey,
  retries = 10
) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    // Do not decode the derived address directly while the create transaction
    // is still propagating. The SDK's getPool() fallback decoder throws an
    // Anchor discriminator error when the account is not a VirtualPool yet.
    // Looking up by the newly-created base mint is the supported, safer path.
    try {
      const pool = await client.state.getPoolByBaseMint(baseMint);

      if (pool) {
        return {
          address: pool.publicKey,
          account: pool.account,
        };
      }
    } catch (error) {
      console.warn("Meteora pool lookup by base mint failed", {
        attempt,
        baseMint: baseMint.toBase58(),
        derivedPoolAddress: derivedPoolAddress.toBase58(),
        error: error instanceof Error ? error.message : String(error),
      });
    }

    console.log("Waiting for Meteora pool", {
      attempt,
      baseMint: baseMint.toBase58(),
      derivedPoolAddress: derivedPoolAddress.toBase58(),
    });

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  return null;
}

export async function launchCreatorTokenDevnet({
  name,
  symbol,
  description,
  imageUrl,
  metadataUri,
}: LaunchCreatorTokenParams) {
  const connection = getConnection();
  const wallet = await getLaunchWallet();
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const curveConfig = getCurveConfig();
  const config = Keypair.generate();
  const baseMint = Keypair.generate();
  const finalMetadata = metadataUri
    ? {
        imageUri: imageUrl,
        metadataUri,
      }
    : await createTokenMetadataUri({
        name,
        symbol,
        description,
        imageUrl,
      });

  const createConfigTx = await client.partner.createConfig({
    config: config.publicKey,
    feeClaimer: wallet.publicKey,
    leftoverReceiver: wallet.publicKey,
    payer: wallet.publicKey,
    quoteMint: USDC_DEVNET,
    ...curveConfig,
  });

  const configSignature = await sendAndConfirmTransaction(
    connection,
    createConfigTx,
    [wallet, config],
    {
      commitment: "confirmed",
    }
  );

  const createPoolTx = await client.creator.createPoolWithFirstBuy({
    createPoolParam: {
      name,
      symbol,
      uri: finalMetadata.metadataUri,
      payer: wallet.publicKey,
      poolCreator: wallet.publicKey,
      config: config.publicKey,
      baseMint: baseMint.publicKey,
    },
    firstBuyParam: {
      buyer: wallet.publicKey,
      buyAmount: getInitialPoolLiquidity(),
      minimumAmountOut: new BN(1),
      referralTokenAccount: null,
    },
  });

  const poolSignature = await sendAndConfirmTransaction(
    connection,
    createPoolTx,
    [wallet, baseMint],
    {
      commitment: "confirmed",
    }
  );

  const poolAddress = deriveDbcPoolAddress(
    USDC_DEVNET,
    baseMint.publicKey,
    config.publicKey
  );
  const pool = await waitForPool(client, baseMint.publicKey, poolAddress);

  if (!pool) {
    throw new Error(
      `Meteora pool not found for base mint ${baseMint.publicKey.toBase58()} ` +
        `(derived address: ${poolAddress.toBase58()}, pool transaction: ${poolSignature})`
    );
  }

  return {
    network: "devnet" as const,
    name,
    symbol,
    description,
    imageUri: finalMetadata.imageUri,
    metadataUri: finalMetadata.metadataUri,
    mintAddress: baseMint.publicKey.toBase58(),
    poolAddress: pool.address.toBase58(),
    configAddress: config.publicKey.toBase58(),
    configSignature,
    poolSignature,
  };
}
