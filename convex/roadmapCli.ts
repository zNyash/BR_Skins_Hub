// The roadmap for Claude: internal functions, callable only through the Convex CLI or dashboard,
// e.g. `bunx convex run roadmapCli:list --prod`. They read and write only `roadmapCards`.

import { internalMutation, internalQuery } from "./_generated/server";
import * as ops from "./lib/roadmapOps";

export const list = internalQuery({ args: {}, handler: (ctx) => ops.listBoard(ctx) });

export const add = internalMutation({ args: ops.createArgs, handler: ops.create });
export const edit = internalMutation({ args: ops.updateArgs, handler: ops.update });
export const move = internalMutation({ args: ops.moveArgs, handler: ops.move });
export const group = internalMutation({ args: ops.groupArgs, handler: ops.group });
export const ungroup = internalMutation({ args: ops.idArgs, handler: ops.ungroup });
export const remove = internalMutation({ args: ops.idArgs, handler: ops.remove });
