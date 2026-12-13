// The roadmap board's functions for the dashboard page. The CLI's are in roadmapCli.ts.

import { staffMutation, staffQuery } from "./lib/functions";
import * as ops from "./lib/roadmapOps";

export const board = staffQuery("roadmap.view")({
	args: {},
	handler: (ctx) => ops.allCards(ctx)
});

export const create = staffMutation("roadmap.edit")({ args: ops.createArgs, handler: ops.create });
export const update = staffMutation("roadmap.edit")({ args: ops.updateArgs, handler: ops.update });
export const move = staffMutation("roadmap.edit")({ args: ops.moveArgs, handler: ops.move });
export const group = staffMutation("roadmap.edit")({ args: ops.groupArgs, handler: ops.group });
export const ungroup = staffMutation("roadmap.edit")({ args: ops.idArgs, handler: ops.ungroup });
export const remove = staffMutation("roadmap.edit")({ args: ops.idArgs, handler: ops.remove });
