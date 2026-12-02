
// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Script, console} from "forge-std/Script.sol";
import {Turing} from "../src/Turing.sol";

contract TuringScript is Script {
    Turing public turing;

    function setUp() public {}

    function run() external returns (Turing) {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);

        turing = new Turing();

        vm.stopBroadcast();

        console.log("Contrato Turing deployado em: ", address(turing));
        return turing;
    }
}
