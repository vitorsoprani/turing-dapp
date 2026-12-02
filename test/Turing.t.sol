// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {Turing} from "../src/Turing.sol";

contract TuringTest is Test {
    Turing public turing;

    address public owner;
    address public roberta = 0x502542668aF09fa7aea52174b9965A7799343Df7;
    address public nome1 = 0x70997970C51812dc3A010C7d01b50e0d17dc79C8;
    address public nome2 = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC;
    address public invasor = address(0xBEEF);

    bytes constant ONLY_ADMIN_ERROR = "Apenas o owner ou a professora podem executar esta funcao";

    event UserUpdated(string codinome, address indexed userAddress);
    event VotingStatusChanged(bool isVotingActive);
    event TokensIssued(string codinome, address indexed recipient, uint256 amount);
    event Voted(string voterCodinome, string candidateCodinome, uint256 amount);
    event BonusAwarded(string voterCodinome, address indexed voterAddress, uint256 amount);

    function setUp() public {
        owner = address(this);
        turing = new Turing();
    }

    // =========================================================================
    // 1. ESTADO INICIAL DO CONTRATO
    // =========================================================================

    function test_InitialMetadataAndSupply() public view {
        assertEq(turing.name(), "Turing");
        assertEq(turing.symbol(), "TUR");
        assertEq(turing.decimals(), 0);
        assertEq(turing.totalSupply(), 0);
    }

    function test_InitialRolesAndVotingStatus() public view {
        assertEq(turing.owner(), owner);
        assertTrue(turing.voting());
        assertEq(turing.users("roberta"), roberta);
        assertEq(turing.users("nome1"), nome1);
        assertEq(turing.codinomes(roberta), "roberta");
        assertEq(turing.codinomes(nome1), "nome1");
    }

    // =========================================================================
    // 2. CONTROLE DE ACESSO (onlyAdmin) - TODAS AS FUNCOES ADMINISTRATIVAS
    // =========================================================================

    // --- updateUser ---
    function test_OnlyAdmin_UpdateUser_RevertsForCommonUser() public {
        vm.prank(nome1);
        vm.expectRevert(ONLY_ADMIN_ERROR);
        turing.updateUser("nome2", address(0x1234));
    }

    function test_OnlyAdmin_UpdateUser_RevertsForIntruder() public {
        vm.prank(invasor);
        vm.expectRevert(ONLY_ADMIN_ERROR);
        turing.updateUser("nome2", address(0x1234));
    }

    function test_OnlyAdmin_UpdateUser_SucceedsForOwner() public {
        address novoAddr = address(0x1111);
        turing.updateUser("nome1", novoAddr);
        assertEq(turing.users("nome1"), novoAddr);
    }

    function test_OnlyAdmin_UpdateUser_SucceedsForRoberta() public {
        address novoAddr = address(0x2222);
        vm.prank(roberta);
        turing.updateUser("nome1", novoAddr);
        assertEq(turing.users("nome1"), novoAddr);
    }

    // --- votingOff ---
    function test_OnlyAdmin_VotingOff_RevertsForCommonUser() public {
        vm.prank(nome1);
        vm.expectRevert(ONLY_ADMIN_ERROR);
        turing.votingOff();
    }

    function test_OnlyAdmin_VotingOff_RevertsForIntruder() public {
        vm.prank(invasor);
        vm.expectRevert(ONLY_ADMIN_ERROR);
        turing.votingOff();
    }

    function test_OnlyAdmin_VotingOff_SucceedsForOwner() public {
        turing.votingOff();
        assertFalse(turing.voting());
    }

    function test_OnlyAdmin_VotingOff_SucceedsForRoberta() public {
        vm.prank(roberta);
        turing.votingOff();
        assertFalse(turing.voting());
    }

    // --- votingOn ---
    function test_OnlyAdmin_VotingOn_RevertsForCommonUser() public {
        turing.votingOff();
        vm.prank(nome1);
        vm.expectRevert(ONLY_ADMIN_ERROR);
        turing.votingOn();
    }

    function test_OnlyAdmin_VotingOn_RevertsForIntruder() public {
        turing.votingOff();
        vm.prank(invasor);
        vm.expectRevert(ONLY_ADMIN_ERROR);
        turing.votingOn();
    }

    function test_OnlyAdmin_VotingOn_SucceedsForOwner() public {
        turing.votingOff();
        turing.votingOn();
        assertTrue(turing.voting());
    }

    function test_OnlyAdmin_VotingOn_SucceedsForRoberta() public {
        turing.votingOff();
        vm.prank(roberta);
        turing.votingOn();
        assertTrue(turing.voting());
    }

    // --- issueToken ---
    function test_OnlyAdmin_IssueToken_RevertsForCommonUser() public {
        vm.prank(nome1);
        vm.expectRevert(ONLY_ADMIN_ERROR);
        turing.issueToken("nome2", 10);
    }

    function test_OnlyAdmin_IssueToken_RevertsForIntruder() public {
        vm.prank(invasor);
        vm.expectRevert(ONLY_ADMIN_ERROR);
        turing.issueToken("nome2", 10);
    }

    function test_OnlyAdmin_IssueToken_SucceedsForOwner() public {
        turing.issueToken("nome1", 10);
        assertEq(turing.balanceOf(nome1), 10);
    }

    function test_OnlyAdmin_IssueToken_SucceedsForRoberta() public {
        vm.prank(roberta);
        turing.issueToken("nome1", 10);
        assertEq(turing.balanceOf(nome1), 10);
    }

    // =========================================================================
    // 3. REGRAS DE NEGOCIO E EVENTOS DAS FUNCOES ADMINISTRATIVAS
    // =========================================================================

    function test_UpdateUser_RevertsOnEmptyCodinome() public {
        vm.expectRevert("Codinome nao pode ser uma string vazia");
        turing.updateUser("", address(0x1234));
    }

    function test_UpdateUser_RevertsOnZeroAddress() public {
        vm.expectRevert("Endereco invalido");
        turing.updateUser("nome1", address(0));
    }

    function test_UpdateUser_EmitsEvent() public {
        address novoAddr = address(0x3333);
        vm.expectEmit(true, false, false, true);
        emit UserUpdated("nome1", novoAddr);
        turing.updateUser("nome1", novoAddr);
    }

    function test_VotingOff_EmitsEvent() public {
        vm.expectEmit(false, false, false, true);
        emit VotingStatusChanged(false);
        turing.votingOff();
    }

    function test_VotingOn_EmitsEvent() public {
        turing.votingOff();
        vm.expectEmit(false, false, false, true);
        emit VotingStatusChanged(true);
        turing.votingOn();
    }

    function test_IssueToken_RevertsOnEmptyCodinome() public {
        vm.expectRevert("Codinome nao pode ser uma string vazia");
        turing.issueToken("", 5);
    }

    function test_IssueToken_RevertsOnZeroAmount() public {
        vm.expectRevert("Quantidade deve ser maior que zero");
        turing.issueToken("nome1", 0);
    }

    function test_IssueToken_RevertsOnUnregisteredCodinome() public {
        vm.expectRevert("Usuario nao autorizado");
        turing.issueToken("desconhecido", 5);
    }

    function test_IssueToken_EmitsEventAndUpdatesSupply() public {
        vm.expectEmit(true, false, false, true);
        emit TokensIssued("nome2", nome2, 7);
        turing.issueToken("nome2", 7);

        assertEq(turing.balanceOf(nome2), 7);
        assertEq(turing.totalSupply(), 7);
    }

    // =========================================================================
    // 4. REGRAS DE NEGOCIO DA VOTACAO (vote)
    // =========================================================================

    function test_Vote_SuccessMintsTokensAndUpdatesState() public {
        vm.prank(nome1);
        vm.expectEmit(false, false, false, true);
        emit Voted("nome1", "nome2", 2);
        turing.vote("nome2", 2);

        assertEq(turing.balanceOf(nome2), 2);
        assertTrue(turing.hasVote("nome1", "nome2"));
        assertEq(turing.voteCount("nome1"), 1);
    }

    function test_Vote_RevertsWhenVotingIsOff() public {
        turing.votingOff();

        vm.prank(nome1);
        vm.expectRevert("A votacao esta pausada");
        turing.vote("nome2", 1);
    }

    function test_Vote_RevertsForUnauthorizedCaller() public {
        vm.prank(invasor);
        vm.expectRevert("Usuario nao autorizado");
        turing.vote("nome2", 1);
    }

    function test_Vote_RevertsForUnregisteredCandidate() public {
        vm.prank(nome1);
        vm.expectRevert("Codinome de destino nao cadastrado");
        turing.vote("inexistente", 1);
    }

    function test_Vote_RevertsWhenVotingForProfessora() public {
        vm.prank(nome1);
        vm.expectRevert("Nao e permitido votar na professora");
        turing.vote("roberta", 1);
    }

    function test_Vote_RevertsOnSelfVote() public {
        vm.prank(nome1);
        vm.expectRevert("Um usuario nao pode votar em si mesmo");
        turing.vote("nome1", 1);
    }

    function test_Vote_RevertsOnZeroAmount() public {
        vm.prank(nome1);
        vm.expectRevert("Quantidade de Turings deve ser maior que 0 e menor ou igual a 2");
        turing.vote("nome2", 0);
    }

    function test_Vote_RevertsOnAmountGreaterThanTwo() public {
        vm.prank(nome1);
        vm.expectRevert("Quantidade de Turings deve ser maior que 0 e menor ou igual a 2");
        turing.vote("nome2", 3);
    }

    function test_Vote_RevertsOnDuplicateVote() public {
        vm.startPrank(nome1);
        turing.vote("nome2", 1);

        vm.expectRevert("Voce ja votou neste codinome");
        turing.vote("nome2", 1);
        vm.stopPrank();
    }

    function test_Vote_Awards1TuringBonusEvery10Votes() public {
        string[10] memory candidatos = [
            "cand1", "cand2", "cand3", "cand4", "cand5",
            "cand6", "cand7", "cand8", "cand9", "cand10"
        ];

        for (uint256 i = 0; i < 10; i++) {
            turing.updateUser(candidatos[i], address(uint160(0x1000 + i)));
        }

        vm.startPrank(nome1);
        for (uint256 i = 0; i < 9; i++) {
            turing.vote(candidatos[i], 1);
        }
        assertEq(turing.balanceOf(nome1), 0);

        vm.expectEmit(true, false, false, true);
        emit BonusAwarded("nome1", nome1, 1);
        turing.vote(candidatos[9], 1);
        vm.stopPrank();

        assertEq(turing.voteCount("nome1"), 10);
        assertEq(turing.balanceOf(nome1), 1);
    }
}
