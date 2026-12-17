import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number) => Promise<Buffer>;

export async function gerarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const chave = await derivar(senha.normalize('NFKC'), sal, 64);
  return `${sal.toString('hex')}:${chave.toString('hex')}`;
}

export async function conferirSenha(senha: string, hash: string): Promise<boolean> {
  const [sal, chave] = hash.split(':').map((p) => Buffer.from(p, 'hex'));
  return timingSafeEqual(await derivar(senha.normalize('NFKC'), sal, 64), chave);
}
