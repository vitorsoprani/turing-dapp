import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI, PROFESSORA_CODINOME } from './config.js';

let provider = null;
let signer = null;
let contrato = null;

/**
 * Conecta à extensão MetaMask do navegador e instancia o contrato.
 * Retorna os dados da sessão conectada.
 */
export async function conectarWallet() {
  if (!window.ethereum) {
    throw new Error('MetaMask não encontrada. Instale a extensão no navegador.');
  }

  // BrowserProvider faz a ponte entre o navegador (window.ethereum) e a biblioteca Ethers
  provider = new ethers.BrowserProvider(window.ethereum);

  // Solicita ao usuário autorização para conectar a conta ativa da MetaMask
  signer = await provider.getSigner();
  const endereco = await signer.getAddress();
  const rede = await provider.getNetwork();

  // Instancia o contrato ligado ao 'signer' (permite ler dados E enviar transações pagando gás)
  contrato = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

  return {
    endereco,
    chainId: rede.chainId.toString(),
    nomeRede: rede.name,
  };
}

/**
 * Consulta o contrato para descobrir o perfil, codinome e saldo da carteira conectada.
 */
export async function obterDadosUsuario(endereco) {
  // Chamadas 'view' são gratuitas e não abrem pop-up na MetaMask
  const [ownerAddr, professoraAddr, meuCodinome, saldoRaw, votacaoAtiva] = await Promise.all([
    contrato.owner(),
    contrato.users(PROFESSORA_CODINOME),
    contrato.codinomes(endereco),
    contrato.balanceOf(endereco),
    contrato.voting(),
  ]);

  // Normalizamos endereços para minúsculo antes de comparar (evita erro de checksum)
  const userLower = endereco.toLowerCase();
  const isOwner = userLower === ownerAddr.toLowerCase();
  const isProfessora = userLower === professoraAddr.toLowerCase();
  const isAdmin = isOwner || isProfessora;
  const isRegistered = meuCodinome.length > 0;

  // Se o usuário estiver cadastrado, busca também quantos votos ele já realizou
  const votosRealizados = isRegistered ? Number(await contrato.voteCount(meuCodinome)) : 0;

  return {
    endereco,
    codinome: isRegistered ? meuCodinome : 'Não cadastrado',
    isAdmin,
    isRegistered,
    saldo: Number(saldoRaw), // Como decimals() == 0, o saldo já é inteiro
    votosRealizados,
    votacaoAtiva,
  };
}

/**
 * Busca todos os codinomes cadastrados no contrato, remove a professora
 * e monta o ranking ordenado do maior para o menor saldo de Turings.
 */
export async function carregarRankingAlunos() {
  const todosCodinomes = await contrato.getCodinomes();

  // Filtra para excluir a professora da lista de alunos votáveis/ranqueados
  const alunos = todosCodinomes.filter(
    (cod) => cod.toLowerCase() !== PROFESSORA_CODINOME.toLowerCase()
  );

  // Consulta endereço e saldo de cada aluno em paralelo
  const listaCompleta = await Promise.all(
    alunos.map(async (codinome) => {
      const addr = await contrato.users(codinome);
      const saldo = await contrato.balanceOf(addr);
      return {
        codinome,
        endereco: addr,
        saldo: Number(saldo),
      };
    })
  );

  // Ordena em ordem decrescente de saldo (maior saldo primeiro)
  return listaCompleta.sort((a, b) => b.saldo - a.saldo);
}

/**
 * Executa a função vote(codinome, quantidade) na blockchain.
 */
export async function enviarVoto(codinome, quantidade) {
  // 1. Envia a transação (abre a MetaMask para o usuário assinar)
  const tx = await contrato.vote(codinome, quantidade);
  // 2. Aguarda a transação ser minerada e incluída em um bloco
  await tx.wait();
  return tx.hash;
}

/**
 * Executa a função administrativa issueToken(codinome, quantidade).
 */
export async function emitirTokens(codinome, quantidade) {
  const tx = await contrato.issueToken(codinome, quantidade);
  await tx.wait();
  return tx.hash;
}

/**
 * Executa votingOn() ou votingOff().
 */
export async function alterarStatusVotacao(ativar) {
  const tx = ativar ? await contrato.votingOn() : await contrato.votingOff();
  await tx.wait();
  return tx.hash;
}

/**
 * Registra ouvintes (listeners) para os eventos emitidos pelo Solidity.
 * Sempre que um evento acontecer na blockchain, o callback 'onAtualizacao' é chamado.
 */
export function escutarEventosDoContrato(onAtualizacao) {
  if (!contrato) return;

  // Remove ouvintes anteriores para não duplicar caso o usuário troque de conta
  contrato.removeAllListeners();

  contrato.on('Voted', (voter, candidate, amount) => {
    onAtualizacao(`Novo voto: ${voter} votou ${amount} TUR em ${candidate}!`);
  });

  contrato.on('TokensIssued', (codinome, _recipient, amount) => {
    onAtualizacao(`Admin emitiu ${amount} TUR para ${codinome}.`);
  });

  contrato.on('BonusAwarded', (voter, _addr, amount) => {
    onAtualizacao(`Bônus! ${voter} completou 10 votos e ganhou ${amount} TUR!`);
  });

  contrato.on('VotingStatusChanged', (isVotingActive) => {
    onAtualizacao(`Status da votação alterado para: ${isVotingActive ? 'ATIVA' : 'PAUSADA'}.`);
  });

  contrato.on('UserUpdated', (codinome) => {
    onAtualizacao(`Cadastro do usuário ${codinome} atualizado.`);
  });
}

/**
 * Traduz erros técnicos do Ethers.js para exibir a mensagem exata do require() do Solidity.
 */
export function extrairMensagemErro(erro) {
  if (erro?.reason) return erro.reason;
  if (erro?.code === 'ACTION_REJECTED') return 'Transação cancelada pelo usuário na MetaMask.';
  return erro?.shortMessage || erro?.message || 'Erro desconhecido na transação.';
}

/**
 * Força a MetaMask a reabrir a janela de seleção de contas (padrão EIP-2255)
 * e reconecta usando a nova carteira escolhida.
 */
export async function trocarCarteira() {
  if (!window.ethereum) {
    throw new Error('MetaMask não encontrada. Instale a extensão no navegador.');
  }

  // Abre o pop-up de permissões da MetaMask para o usuário marcar outra conta
  await window.ethereum.request({
    method: 'wallet_requestPermissions',
    params: [{ eth_accounts: {} }],
  });

  // Lê a nova conta ativa e recria o signer e a instância do contrato
  return await conectarWallet();
}
