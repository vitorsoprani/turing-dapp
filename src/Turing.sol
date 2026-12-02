// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract Turing is ERC20 {
    address public owner;
    bool public voting;

    mapping(string => address) public users;
    mapping(address => string) public codinomes;
    mapping(string => mapping(string => bool)) public hasVote;
    mapping(string => int32) public voteCount;

    string[] public codinomesList;

    event UserUpdated(string codinome, address indexed userAddress);
    event VotingStatusChanged(bool isVotingActive);
    event TokensIssued(string codinome, address indexed recipient, uint256 amount);
    event Voted(string voterCodinome, string candidateCodinome, uint256 amount);
    event BonusAwarded(string voterCodinome, address indexed voterAddress, uint256 amount);

    modifier onlyAdmin() {
        require(
            msg.sender == owner || msg.sender == users["roberta"],
            "Apenas o owner ou a professora podem executar esta funcao"
        );
        _;
    }

    constructor() ERC20("Turing", "TUR") {
        owner = msg.sender;
        voting = true;

        _addUser("roberta", 0x502542668aF09fa7aea52174b9965A7799343Df7);
        _addUser("nome1", 0x70997970C51812dc3A010C7d01b50e0d17dc79C8);
        _addUser("nome2", 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC);
        _addUser("nome3", 0x90F79bf6EB2c4f870365E785982E1f101E93b906);
        _addUser("nome4", 0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65);
        _addUser("nome5", 0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc);

        // Nenhum _mint inicial, "Uncapped Lazy Supply"
    }

    function _addUser(string memory codinome, address addr) internal {
        users[codinome] = addr;
        codinomes[addr] = codinome;
        codinomesList.push(codinome);
    }

    function decimals() public pure override returns (uint8) {
        return 0;
    }

    function updateUser(string memory codinome, address user_addr) external onlyAdmin {
        require(bytes(codinome).length > 0, "Codinome nao pode ser uma string vazia");
        require(user_addr != address(0), "Endereco invalido");

        address oldAddr = users[codinome];

        users[codinome] = user_addr;
        codinomes[user_addr] = codinome;
        delete codinomes[oldAddr];
        emit UserUpdated(codinome, user_addr);
    }

    function votingOn() external onlyAdmin {
        voting = true;
        emit VotingStatusChanged(true);
    }

    function votingOff() external onlyAdmin {
        voting = false;
        emit VotingStatusChanged(false);
    }

    function issueToken(string memory codinome, uint256 qtde_de_Turings) external onlyAdmin {
        require(bytes(codinome).length > 0, "Codinome nao pode ser uma string vazia");
        require(qtde_de_Turings > 0, "Quantidade deve ser maior que zero");

        address recipient = users[codinome];
        require(recipient != address(0), "Usuario nao autorizado");

        _mint(recipient, qtde_de_Turings);

        emit TokensIssued(codinome, recipient, qtde_de_Turings);
    }

    function vote(string memory codinome, uint256 qtde_de_Turings) external {
        require(voting, "A votacao esta pausada");

        string memory voterCodinome = codinomes[msg.sender];
        require(
            bytes(voterCodinome).length > 0 && users[voterCodinome] == msg.sender,
            "Usuario nao autorizado"
        );

        address candidateAddr = users[codinome];
        require(candidateAddr != address(0), "Codinome de destino nao cadastrado");
        require(candidateAddr != users["roberta"], "Nao e permitido votar na professora");
        require(candidateAddr != msg.sender, "Um usuario nao pode votar em si mesmo");

        require(
            qtde_de_Turings > 0 && qtde_de_Turings <= 2,
            "Quantidade de Turings deve ser maior que 0 e menor ou igual a 2"
        );
        require(!hasVote[voterCodinome][codinome], "Voce ja votou neste codinome");

        hasVote[voterCodinome][codinome] = true;

        _mint(candidateAddr, qtde_de_Turings);

        emit Voted(voterCodinome, codinome, qtde_de_Turings);

        voteCount[voterCodinome] += 1;
        if (voteCount[voterCodinome] % 10 == 0) {
            _mint(msg.sender, 1);
            emit BonusAwarded(voterCodinome, msg.sender, 1);
        }
    }

    function getCodinomes() external view returns (string[] memory) {
        return codinomesList;
    }
}
