/**
 * Exibe uma mensagem colorida no topo da interface ('info', 'sucesso' ou 'erro').
 */
export function mostrarAlerta(mensagem, tipo = 'info') {
  const el = document.getElementById('alerta-feedback');
  el.textContent = mensagem;
  el.className = `alerta ${tipo}`;
}

export function ocultarAlerta() {
  document.getElementById('alerta-feedback').className = 'alerta hidden';
}

/**
 * Atualiza o cabeçalho, o badge da votação e exibe/oculta os painéis conforme o perfil.
 */
export function atualizarInterfaceUsuario(dadosUsuario, infoRede) {
  document.getElementById('status-rede').textContent =
    `Conectado na rede ${infoRede.nomeRede} (Chain ID: ${infoRede.chainId})`;

    const btnConectar = document.getElementById('btn-conectar');
  btnConectar.textContent = 'Trocar Carteira';
  btnConectar.disabled = false;

  // Preenche a barra de dados do usuário
  document.getElementById('barra-usuario').classList.remove('hidden');
  document.getElementById('user-address').textContent = encurtarEndereco(dadosUsuario.endereco);
  document.getElementById('user-codinome').textContent = dadosUsuario.codinome;
  document.getElementById('user-saldo').textContent = `${dadosUsuario.saldo} TUR`;
  document.getElementById('user-votos').textContent = `(${dadosUsuario.votosRealizados} votos realizados)`;

  // Define o rótulo de perfil
  let perfilTexto = 'Não Autorizado';
  if (dadosUsuario.isAdmin && dadosUsuario.isRegistered) perfilTexto = 'Superusuário + Aluno/Prof';
  else if (dadosUsuario.isAdmin) perfilTexto = 'Superusuário (Admin)';
  else if (dadosUsuario.isRegistered) perfilTexto = 'Usuário Comum (Registrado)';
  document.getElementById('user-perfil').textContent = perfilTexto;

  // Atualiza o badge de status da votação
  const badge = document.getElementById('badge-votacao');
  badge.textContent = dadosUsuario.votacaoAtiva ? 'ATIVA' : 'PAUSADA';
  badge.className = `badge ${dadosUsuario.votacaoAtiva ? 'ativa' : 'pausada'}`;

  // Controle de visibilidade dos painéis conforme especificação:
  // - Usuários comuns registrados veem o painel de voto
  // - Superusuários veem também o painel administrativo
  const painelVoto = document.getElementById('painel-votacao');
  const painelAdmin = document.getElementById('painel-admin');

  painelVoto.classList.toggle('hidden', !dadosUsuario.isRegistered);
  painelAdmin.classList.toggle('hidden', !dadosUsuario.isAdmin);

  if (!dadosUsuario.isRegistered && !dadosUsuario.isAdmin) {
    mostrarAlerta('Atenção: esta carteira não está autorizada no contrato.', 'erro');
  }
}

/**
 * Preenche os campos <select> de voto e emissão de tokens com os alunos (sem a professora)
 * e renderiza a tabela de ranking ordenada.
 */
export function renderizarRankingESelects(rankingAlunos) {
  const selectVote = document.getElementById('select-vote-codinome');
  const selectIssue = document.getElementById('select-issue-codinome');
  const tbody = document.getElementById('tabela-ranking');

  // Limpa conteúdos anteriores
  selectVote.innerHTML = '<option value="">-- Selecione um aluno --</option>';
  selectIssue.innerHTML = '<option value="">-- Selecione um aluno --</option>';
  tbody.innerHTML = '';

  // Ordena alfabeticamente para os menus suspensos (<select>)
  const alunosAlfabetico = [...rankingAlunos].sort((a, b) => a.codinome.localeCompare(b.codinome));
  alunosAlfabetico.forEach((aluno) => {
    const optVote = new Option(aluno.codinome, aluno.codinome);
    const optIssue = new Option(aluno.codinome, aluno.codinome);
    selectVote.add(optVote);
    selectIssue.add(optIssue);
  });

  // Renderiza a tabela usando a lista já ordenada por saldo decrescente
  if (rankingAlunos.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="texto-centro">Nenhum aluno encontrado.</td></tr>';
    return;
  }

  rankingAlunos.forEach((aluno, index) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>#${index + 1}</strong></td>
      <td>${aluno.codinome}</td>
      <td><code>${encurtarEndereco(aluno.endereco)}</code></td>
      <td><strong>${aluno.saldo} TUR</strong></td>
    `;
    tbody.appendChild(tr);
  });
}

function encurtarEndereco(addr) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}
