'use client';

export default function Erro({ reset }: { reset: () => void }) {
  return (
    <div className="largura pagina">
      <div className="cartao vazio" role="alert">
        <h1>Não foi possível abrir esta página</h1>
        <p>Tente de novo. Se continuar, volte daqui a alguns minutos.</p>
        <button className="botao" onClick={reset}>Tentar de novo</button>
      </div>
    </div>
  );
}
