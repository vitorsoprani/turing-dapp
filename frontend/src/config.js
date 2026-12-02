// Importa o JSON gerado automaticamente pelo comando "forge build"
import TuringArtifact from '../../out/Turing.sol/Turing.json';

// Lê o endereço do contrato definido no arquivo frontend/.env
export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;

// Extrai apenas o array ABI (a lista de funções e eventos do contrato)
export const CONTRACT_ABI = TuringArtifact.abi;

// Codinome da professora usado no contrato para filtrar listas e identificar superusuário
export const PROFESSORA_CODINOME = 'roberta';

// Validação preventiva para avisar no console se o .env não foi configurado
if (!CONTRACT_ADDRESS) {
  console.error('ERRO: VITE_CONTRACT_ADDRESS não definido no arquivo frontend/.env');
}
