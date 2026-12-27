// Deklarasi tipe aset audio lokal agar dapat diimpor secara aman oleh TypeScript dan ESLint
declare module "*.wav" {
  const value: number;
  export default value;
}
