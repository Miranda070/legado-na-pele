import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password || password.length < 8) {
  console.error('Uso: npm run hash-password -- "sua-senha-com-8-ou-mais-caracteres"');
  process.exit(1);
}

bcrypt.hash(password, 12).then((hash) => {
  console.log("\nCole isto no seu .env (mantenha as aspas simples):\n");
  console.log(`ADMIN_PASSWORD_HASH='${hash}'\n`);
});
