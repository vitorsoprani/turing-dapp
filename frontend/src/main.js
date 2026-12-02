import {
  conectarWallet,
  trocarCarteira,
  obterDadosUsuario,
  carregarRankingAlunos,
  enviarVoto,
  emitirTokens,
  alterarStatusVotacao,
  escutarEventosDoContrato,
  extrairMensagemErro,
} from './blockchain.js';

import {
  mostrarAlerta,
  ocultarAlerta,
  atualizarInterfaceUsuario,
  renderizarRankingESelects,
} from './ui.js';

let sessaoAtual = null;

/**
 * Recarrega todos os dados da blockchain (status do usuário + ranking) e atualiza a tela.
 */
async function sincronizarTela() {
  if (!sessaoAtual) return;

  const [dadosUsuario, ranking] = await Promise.all([
    obterDadosUsuario(sessaoAtual.endereco),
    carregarRankingAlunos(),
  ]);

  atualizarInterfaceUsuario(dadosUsuario, sessaoAtual);
  renderizarRankingESelects(ranking);
}

/**
 * Conecta pela primeira vez ou força a troca de conta se já houver sessão ativa.
 */
async function iniciarConexao(forcarTroca = false) {
  try {
    ocultarAlerta();
    sessaoAtual = forcarTroca ? await trocarCarteira() : await conectarWallet();
    await sincronizarTela();

    escutarEventosDoContrato(async (mensagemEvento) => {
      mostrarAlerta(mensagemEvento, 'info');
      await sincronizarTela();
    });
  } catch (erro) {
    mostrarAlerta(extrairMensagemErro(erro), 'erro');
  }
}

// Ao clicar no botão, passa 'true' se já existir uma sessão conectada
document.getElementById('btn-conectar').addEventListener('click', () => {
  iniciarConexao(Boolean(sessaoAtual));
});

// ============================================================================
// REGISTRO DOS EVENTOS DE CLIQUE E FORMULÁRIOS DA INTERFACE
// ============================================================================

document.getElementById('btn-conectar').addEventListener('click', iniciarConexao);

document.getElementById('btn-atualizar-ranking').addEventListener('click', async () => {
  try {
    await sincronizarTela();
    mostrarAlerta('Ranking atualizado com sucesso.', 'sucesso');
  } catch (erro) {
    mostrarAlerta(extrairMensagemErro(erro), 'erro');
  }
});

// Envio do formulário de VOTO
document.getElementById('form-vote').addEventListener('submit', async (evento) => {
  evento.preventDefault(); // Evita que a página recarregue ao enviar o formulário

  const codinome = document.getElementById('select-vote-codinome').value;
  const quantidade = Number(document.getElementById('input-vote-qtd').value);

  try {
    mostrarAlerta('Confirme a transação de voto na MetaMask...', 'info');
    const hash = await enviarVoto(codinome, quantidade);
    mostrarAlerta(`Voto registrado com sucesso! Hash: ${hash.slice(0, 12)}...`, 'sucesso');
    await sincronizarTela();
  } catch (erro) {
    mostrarAlerta(extrairMensagemErro(erro), 'erro');
  }
});

// Envio do formulário de EMISSÃO DE TOKENS (Superusuário)
document.getElementById('form-issue').addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const codinome = document.getElementById('select-issue-codinome').value;
  const quantidade = Number(document.getElementById('input-issue-qtd').value);

  try {
    mostrarAlerta('Confirme a emissão de tokens na MetaMask...', 'info');
    const hash = await emitirTokens(codinome, quantidade);
    mostrarAlerta(`${quantidade} TUR emitidos para ${codinome}! Hash: ${hash.slice(0, 12)}...`, 'sucesso');
    await sincronizarTela();
  } catch (erro) {
    mostrarAlerta(extrairMensagemErro(erro), 'erro');
  }
});

// Botões de ATIVAR / PAUSAR votação (Superusuário)
document.getElementById('btn-voting-on').addEventListener('click', async () => {
  try {
    mostrarAlerta('Ativando votação na blockchain...', 'info');
    await alterarStatusVotacao(true);
    mostrarAlerta('Votação ativada!', 'sucesso');
    await sincronizarTela();
  } catch (erro) {
    mostrarAlerta(extrairMensagemErro(erro), 'erro');
  }
});

document.getElementById('btn-voting-off').addEventListener('click', async () => {
  try {
    mostrarAlerta('Pausando votação na blockchain...', 'info');
    await alterarStatusVotacao(false);
    mostrarAlerta('Votação pausada!', 'sucesso');
    await sincronizarTela();
  } catch (erro) {
    mostrarAlerta(extrairMensagemErro(erro), 'erro');
  }
});

// Se o usuário trocar de conta diretamente na extensão da MetaMask:
if (window.ethereum) {
  window.ethereum.on('accountsChanged', (contas) => {
    if (contas.length === 0) {
      // Recarrega a página caso o usuário desconecte todas as contas na extensão
      window.location.reload();
    } else {
      iniciarConexao(false);
    }
  });

  window.ethereum.on('chainChanged', () => {
    window.location.reload();
  });
}
