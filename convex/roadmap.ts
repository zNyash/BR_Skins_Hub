// The roadmap board's functions for the dashboard page. The CLI's are in roadmapCli.ts.

import { adminMutation, serverQuery } from "./lib/functions";
import * as ops from "./lib/roadmapOps";

export const board = serverQuery({
	args: {},
	handler: (ctx) => ops.allCards(ctx)
});

export const create = adminMutation({ args: ops.createArgs, handler: ops.create });
export const update = adminMutation({ args: ops.updateArgs, handler: ops.update });
export const move = adminMutation({ args: ops.moveArgs, handler: ops.move });
export const group = adminMutation({ args: ops.groupArgs, handler: ops.group });
export const ungroup = adminMutation({ args: ops.idArgs, handler: ops.ungroup });
export const remove = adminMutation({ args: ops.idArgs, handler: ops.remove });
