import { describe, expect, it } from "vitest";
import { dashboardTitle } from "./dashboard-title";

const lists = {
	players: [{ _id: "p1", name: "NYASH" }],
	skins: [{ _id: "s1", name: "zdryash new" }],
	devices: []
};

describe("dashboardTitle", () => {
	it("names the dashboard home", () => {
		expect(dashboardTitle("/dashboard", lists)).toBe("Dashboard · BR Skins Hub");
	});

	it("names each section", () => {
		expect(dashboardTitle("/dashboard/players", lists)).toBe("Players · Dashboard");
		expect(dashboardTitle("/dashboard/roadmap", lists)).toBe("Roadmap · Dashboard");
		expect(dashboardTitle("/dashboard/theme", lists)).toBe("Theme · Dashboard");
	});

	it("names the item an editor has open", () => {
		expect(dashboardTitle("/dashboard/players/p1", lists)).toBe("NYASH · Dashboard");
		expect(dashboardTitle("/dashboard/skins/s1", lists)).toBe("zdryash new · Dashboard");
	});

	it("falls back to the section for an unknown item", () => {
		expect(dashboardTitle("/dashboard/devices/missing", lists)).toBe("Devices · Dashboard");
	});
});
