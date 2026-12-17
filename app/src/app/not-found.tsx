import Link from 'next/link';

export default function NaoEncontrada() {
  return (
    <div className="largura pagina">
      <div className="cartao vazio">
        <h1>Página não encontrada</h1>
        <p>Este endereço não existe ou o passeio saiu do ar.</p>
        <Link className="botao" href="/trilhas">Ver trilhas</Link>
      </div>
    </div>
  );
}
