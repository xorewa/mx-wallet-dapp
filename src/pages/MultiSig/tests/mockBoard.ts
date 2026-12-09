import { MultisigController } from 'lib/sdkCore';
import type { Board } from '../board';

export const mockBoard = (board: Board) => {
  jest
    .spyOn(MultisigController.prototype, 'getQuorum')
    .mockResolvedValue(board.quorum);
  jest
    .spyOn(MultisigController.prototype, 'getAllBoardMembers')
    .mockResolvedValue(board.members);
  jest
    .spyOn(MultisigController.prototype, 'getAllProposers')
    .mockResolvedValue(board.proposers);
  jest
    .spyOn(MultisigController.prototype, 'getUserRole')
    .mockResolvedValue(board.role);
  jest
    .spyOn(MultisigController.prototype, 'getPendingActionFullInfo')
    .mockResolvedValue(board.actions);
  jest
    .spyOn(MultisigController.prototype, 'getActionGroup')
    .mockImplementation(async ({ groupId }) => board.groups?.[groupId] ?? []);
};
