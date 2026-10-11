export const worthIdl = {
  address: "FBYUHStkYfQ9i9ZwVVFB6yXN2iQUGbnQ5aFoxYbYWLCz",
  metadata: { name: "worth", version: "0.1.0", spec: "0.1.0" },
  instructions: [
    {
      name: "createOrder",
      discriminator: [141, 54, 37, 207, 237, 210, 250, 215],
      accounts: [
        { name: "config", writable: false },
        { name: "admin", signer: true },
        { name: "buyer", writable: true, signer: true },
        { name: "creator", writable: false },
        { name: "mint", writable: false },
        { name: "source", writable: true },
        { name: "order", writable: true },
        { name: "vault", writable: true },
        { name: "tokenProgram", address: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
        { name: "associatedTokenProgram", address: "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL" },
        { name: "systemProgram", address: "11111111111111111111111111111111" },
      ],
      args: [
        { name: "orderId", type: { array: ["u8", 32] } },
        { name: "amountBaseUnits", type: "u64" },
        { name: "authorityEpoch", type: "u64" },
        { name: "expiresAt", type: "i64" },
      ],
    },
  ],
} as const;
