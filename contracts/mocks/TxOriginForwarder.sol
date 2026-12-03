// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Test helper: a stand-in for a wallet that forwards calls through a helper
// contract. The call arrives at the target with this contract as msg.sender
// while the user's wallet is still tx.origin.
contract TxOriginForwarder {
    function forward(address target, bytes calldata data) external returns (bytes memory) {
        (bool ok, bytes memory out) = target.call(data);
        if (!ok) {
            assembly {
                revert(add(out, 32), mload(out))
            }
        }
        return out;
    }
}
