import * as anchor from "@coral-xyz/anchor";
import { Buffer } from "buffer";
import process from "node:process";
import type { PaidDmEscrow } from "../target/types/paid_dm_escrow";

async function main() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.paidDmEscrow as anchor.Program<PaidDmEscrow>;
  const feeWalletValue = process.env.CONFIG_FEE_WALLET;
  const feeBpsValue = process.env.CONFIG_FEE_BPS;

  if (!feeWalletValue || !feeBpsValue) {
    throw new Error("Set CONFIG_FEE_WALLET and CONFIG_FEE_BPS before running.");
  }

  const feeWallet = new anchor.web3.PublicKey(feeWalletValue);
  const feeBps = Number(feeBpsValue);
  if (!Number.isInteger(feeBps) || feeBps < 0 || feeBps > 1_000) {
    throw new Error("CONFIG_FEE_BPS must be an integer from 0 to 1000.");
  }

  const [config] = anchor.web3.PublicKey.findProgramAddressSync(
    [Buffer.from("config")],
    program.programId,
  );
  const upgradeableLoaderProgramId = new anchor.web3.PublicKey(
    "BPFLoaderUpgradeab1e11111111111111111111111",
  );
  const [programData] = anchor.web3.PublicKey.findProgramAddressSync(
    [program.programId.toBuffer()],
    upgradeableLoaderProgramId,
  );

  const existingConfig = await program.account.escrowConfig.fetchNullable(config);
  if (existingConfig) {
    throw new Error(`Config is already initialized at ${config.toBase58()}.`);
  }

  const signature = await program.methods
    .initializeConfig(feeWallet, feeBps)
    .accounts({
      admin: provider.wallet.publicKey,
      program: program.programId,
      programData,
      config,
      systemProgram: anchor.web3.SystemProgram.programId,
    })
    .rpc();

  console.log("Config initialized.");
  console.log("Config PDA:", config.toBase58());
  console.log("Fee wallet:", feeWallet.toBase58());
  console.log("Fee basis points:", feeBps);
  console.log("Transaction:", signature);
}

main().catch((error: unknown) => {
  console.error("Failed to initialize config:", error);
  process.exitCode = 1;
});
