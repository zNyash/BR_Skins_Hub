import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLAG_CODES, OSU_ICONS } from "./osu-icons";
import { bioIconNames, renderBio } from "./render";

const render = (text: string) => renderBio(text, { icon: () => undefined });
const LINK = 'target="_blank" rel="nofollow ugc noopener noreferrer"';

/** Every element opened in `html` is closed, in order (void elements aside). */
function balanced(html: string): boolean {
	const VOID = new Set(["br", "img", "input"]);
	const stack: string[] = [];
	for (const [, close, name] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/g)) {
		if (VOID.has(name)) continue;
		if (!close) stack.push(name);
		else if (stack.pop() !== name) return false;
	}
	return stack.length === 0;
}

describe("renderBio: text styles", () => {
	it("wraps everything in .bio", () => {
		expect(render("hi")).toMatch(/^<div class="bio">.*<\/div>$/s);
	});

	it.each([
		["b", "strong"],
		["i", "em"],
		["u", "u"],
		["s", "del"],
		["strike", "del"]
	])("[%s] → <%s>", (tag, el) => {
		expect(render(`[${tag}]x[/${tag}]`)).toContain(`<${el}>x</${el}>`);
	});

	it("clamps [size] to 30–200%", () => {
		expect(render("[size=10]x[/size]")).toContain("font-size: 30%");
		expect(render("[size=500]x[/size]")).toContain("font-size: 200%");
		expect(render("[size=150]x[/size]")).toContain("font-size: 150%");
	});

	it("shows a bad [size] as typed", () => {
		expect(render("[size=abc]x[/size]")).toContain("[size=abc]x[/size]");
	});

	it("turns [color] into OKLCH numbers", () => {
		const html = render("[color=#ff0000]x[/color]");
		expect(html).toMatch(
			/class="bio-color" style="--bio-color-l:0\.63;--bio-color-c:0\.258;--bio-color-h:29"/
		);
		expect(render("[color=#f00]x[/color]")).toContain("--bio-color-h:29");
		expect(render("[color=red]x[/color]")).toContain("--bio-color-h:29");
	});

	it("shows a [color] that isn't a color as typed", () => {
		const html = render("[color=red;background:url(x)]x[/color]");
		expect(html).toContain("[color=red;background:url(x)]x[/color]");
		expect(html).not.toContain("style=");
	});

	it("aligns with [centre], [left], [right]", () => {
		for (const a of ["centre", "left", "right"]) {
			expect(render(`[${a}]x[/${a}]`)).toContain(`<div class="bio-align" data-align="${a}">`);
		}
	});
});

describe("renderBio: links and media", () => {
	it("links [url] both ways", () => {
		expect(render("[url]https://a.b[/url]")).toContain(
			`<a href="https://a.b" ${LINK}>https://a.b</a>`
		);
		expect(render("[url=https://a.b]t[/url]")).toContain(`<a href="https://a.b" ${LINK}>t</a>`);
	});

	it("drops a link that isn't http(s), keeping its text", () => {
		const html = render("[url=javascript:alert(1)]t[/url]");
		expect(html).toContain("t");
		expect(html).not.toContain("<a");
	});

	it("links [email] with mailto", () => {
		expect(render("[email]a@b.c[/email]")).toContain('href="mailto:a@b.c"');
	});

	it("links [profile] by id or by name", () => {
		expect(render("[profile=2]peppy[/profile]")).toContain('href="https://osu.ppy.sh/users/2"');
		expect(render("[profile]peppy[/profile]")).toContain('href="https://osu.ppy.sh/users/@peppy"');
	});

	it("loads [img] lazily with no referrer", () => {
		const html = render("[img]https://i.imgur.com/x.png[/img]");
		expect(html).toContain('<img class="bio-img" src="https://i.imgur.com/x.png"');
		expect(html).toContain('loading="lazy"');
		expect(html).toContain('referrerpolicy="no-referrer"');
	});

	it("draws an [imagemap] with link and plain areas", () => {
		const html = render(
			"[imagemap]\nhttps://a.b/i.png\n10 20 30 40 https://a.b Title\n0 0 5 5 #\n[/imagemap]"
		);
		expect(html).toContain('<div class="bio-imagemap">');
		expect(html).toMatch(
			/<a class="bio-imagemap-area" href="https:\/\/a\.b" title="Title" style="left:10%;top:20%;width:30%;height:40%"/
		);
		expect(html).toMatch(
			/<span class="bio-imagemap-area" style="left:0%;top:0%;width:5%;height:5%"/
		);
	});

	it("shows a malformed [imagemap] as typed", () => {
		const html = render("[imagemap]\nhttps://a.b/i.png\n10 twenty 30 40 #\n[/imagemap]");
		expect(html).toContain("[imagemap]");
		expect(html).not.toContain("bio-imagemap");
	});

	it("embeds [youtube] up to 5 times, then links", () => {
		const one = "[youtube]dQw4w9WgXcQ[/youtube]";
		expect(render(one)).toContain('src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"');
		const six = render(one.repeat(6));
		expect(six.match(/<iframe/g)).toHaveLength(5);
		expect(six).toContain('href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"');
	});

	it("shows a bad [youtube] id as typed", () => {
		expect(render("[youtube]nope[/youtube]")).toContain("[youtube]nope[/youtube]");
	});

	it("plays [audio] only when asked", () => {
		expect(render("[audio]https://a.b/x.mp3[/audio]")).toContain(
			'<audio class="bio-audio" controls preload="none"'
		);
	});
});

describe("renderBio: blocks", () => {
	it("folds [box] and [spoilerbox], closed", () => {
		const box = render("[box=Hi]x[/box]");
		expect(box).toMatch(/<details class="bio-box" data-depth="1"><summary>Hi<\/summary>/);
		expect(box).not.toContain(" open");
		expect(render("[spoilerbox]x[/spoilerbox]")).toContain("<summary>SPOILER</summary>");
	});

	it("folds a [box=] with no title", () => {
		expect(render("[box=]x[/box]")).toContain("<summary></summary>");
	});

	it("breaks the line in a box title that spans lines", () => {
		expect(render("[box=Pokémon\n    Osu! Br Collab]x[/box]")).toContain(
			"<summary>Pokémon<br>Osu! Br Collab</summary>"
		);
	});

	it("renders BBCode in a box title", () => {
		expect(render("[box=[b]Setup[/b]]x[/box]")).toContain(
			"<summary><strong>Setup</strong></summary>"
		);
	});

	it("hides [spoiler] until clicked", () => {
		expect(render("[spoiler]x[/spoiler]")).toContain(
			'<label class="bio-spoiler"><input type="checkbox"'
		);
	});

	it("renders [c] and [code]", () => {
		expect(render("[c]a<b[/c]")).toContain('<code class="bio-inline-code">a&lt;b</code>');
		expect(render("[code]  x[/code]")).toContain('<pre class="bio-code">  x</pre>');
	});

	it("labels and highlights [code lang=…]", () => {
		const html = render("[code lang=ts]const a = 1;[/code]");
		expect(html).toContain('<div class="bio-code-lang">TypeScript <span>.ts</span></div>');
		expect(html).toContain('<span class="hljs-keyword">const</span>');
		expect(render("[code lang=zig]x[/code]")).toContain(
			'<div class="bio-code-lang">zig <span>.zig</span></div>'
		);
		expect(render('[code lang="a b"]x[/code]')).not.toContain("bio-code-lang");
	});

	it("renders lists with a title", () => {
		expect(render("[list][*]a[*]b[/list]")).toContain(
			'<ul class="bio-list"><li>a</li><li>b</li></ul>'
		);
		expect(render("[list=1][*]a[/list]")).toContain('<ol class="bio-list">');
		expect(render("[list]Mappers[*]a[/list]")).toContain(
			'<div class="bio-list-title">Mappers</div>'
		);
	});

	it("renders [heading]", () => {
		expect(render("[heading]h[/heading]")).toContain('class="bio-heading" data-level="1"');
	});

	it("renders a plain [notice]", () => {
		const html = render("[notice]x[/notice]");
		expect(html).toContain('<div class="bio-notice" data-depth="1">');
		expect(html).not.toContain("data-type");
	});

	it("raises nested neutral blocks one layer, up to three", () => {
		const html = render("[notice][box=a][notice][notice]x[/notice][/notice][/box][/notice]");
		expect(html.match(/data-depth="(\d)"/g)).toEqual([
			'data-depth="1"',
			'data-depth="2"',
			'data-depth="3"',
			'data-depth="3"'
		]);
	});

	it("names the author of a [quote]", () => {
		expect(render('[quote="Ana"]x[/quote]')).toMatch(
			/<blockquote class="bio-quote"><div class="bio-quote-author">Ana wrote:<\/div>/
		);
	});

	it("turns line breaks and [br] into <br>", () => {
		expect(render("a\nb")).toContain("a<br>b");
		expect(render("a[br]b")).toContain("a<br>b");
	});
});

describe("renderBio: hostile and broken input", () => {
	it.each([
		'[url=" onmouseover=alert(1) x="]t[/url]',
		"[color=red;background:url(x)]x[/color]",
		"[img]javascript:alert(1)[/img]",
		'[notice color=1"><script>]x[/notice]',
		"<script>alert(1)</script>",
		"[url]javascript:alert(1)[/url]",
		'[box=<img src=x onerror="alert(1)">]x[/box]',
		"[audio]javascript:alert(1)[/audio]"
	])("%s never becomes markup", (input) => {
		const html = render(input);
		expect(html).not.toContain("<script");
		expect(html).not.toMatch(/<[^>]*\son\w+=/);
		expect(html).not.toMatch(/<[^>]*javascript:/);
		expect(balanced(html)).toBe(true);
	});

	it("escapes HTML in text", () => {
		expect(render("<script>alert(1)</script>")).toContain("&lt;script&gt;");
	});

	it.each([
		"[b][i]x[/b][/i]",
		"x[notice]y",
		"y[/box]",
		"[list][*]a[box=t]b[/list][/box]",
		"[quote]a[*]b"
	])("%s gives balanced HTML", (input) => {
		expect(balanced(render(input))).toBe(true);
	});
});

describe("bioIconNames", () => {
	it("lists the icons a text uses", () => {
		expect(bioIconNames("[icon=heart] [icon=Heart] [icon=star]")).toEqual(["heart", "star"]);
	});
});

describe("renderBio: our tags and icons", () => {
	const LUCIDE = new Set([
		"heart",
		"star",
		"info",
		"triangle-alert",
		"octagon-alert",
		"circle-check",
		"download"
	]);
	const withIcons = (text: string) =>
		renderBio(text, {
			icon: (name) =>
				LUCIDE.has(name)
					? { body: `<path data-icon="${name}"/>`, width: 24, height: 24 }
					: undefined
		});

	it.each([
		["info", "info"],
		["warning", "triangle-alert"],
		["danger", "octagon-alert"],
		["success", "circle-check"]
	])("[notice type=%s] gets its color and the %s icon", (type, icon) => {
		const html = withIcons(`[notice type=${type}]x[/notice]`);
		expect(html).toContain(`data-type="${type}"`);
		expect(html).toContain(
			`<svg class="bio-notice-icon" viewBox="0 0 24 24" aria-hidden="true"><path data-icon="${icon}"/></svg>`
		);
	});

	it("swaps or removes a notice's icon", () => {
		expect(withIcons("[notice type=info icon=star]x[/notice]")).toContain('data-icon="star"');
		expect(withIcons("[notice type=info icon=none]x[/notice]")).not.toContain("bio-notice-icon");
	});

	it("colors a notice by hue, with no icon", () => {
		const html = withIcons("[notice color=200]x[/notice]");
		expect(html).toContain('style="--bio-h: 200"');
		expect(html).not.toContain("bio-notice-icon");
	});

	it("ignores a hue out of range, keeping the notice", () => {
		for (const bad of ["999", "abc", "-5"]) {
			const html = withIcons(`[notice color=${bad}]x[/notice]`);
			expect(html).toContain('<div class="bio-notice" data-depth="1">');
			expect(html).not.toContain("--bio-h");
		}
	});

	it("puts a notice's [title] above its body; a second one shows as typed", () => {
		expect(withIcons("[notice][title]T[/title]body[/notice]")).toContain(
			'<div class="bio-notice-body"><div class="bio-notice-title">T</div><div>body</div>'
		);
		expect(withIcons("[notice][title]T[/title][title]U[/title][/notice]")).toContain(
			"[title]U[/title]"
		);
	});

	it("doesn't count colored notices as a level", () => {
		const html = withIcons("[notice][notice type=info][notice]x[/notice][/notice][/notice]");
		expect(html.match(/data-depth="(\d)"/g)).toEqual([
			'data-depth="1"',
			'data-depth="2"',
			'data-depth="2"'
		]);
	});

	it("renders [heading=2] and [heading=3], not 4", () => {
		expect(withIcons("[heading=2]h[/heading]")).toContain('data-level="2"');
		expect(withIcons("[heading=3]h[/heading]")).toContain('data-level="3"');
		expect(withIcons("[heading=4]h[/heading]")).toContain("[heading=4]h[/heading]");
	});

	it("renders [button] with its icon; a bad link keeps only the text", () => {
		const html = withIcons("[button=https://a.b icon=download]Get[/button]");
		expect(html).toContain(
			`<a class="bio-button" href="https://a.b" ${LINK}><svg class="bio-icon"`
		);
		expect(html).toContain('data-icon="download"');
		expect(html).toContain("Get</a>");
		const bad = withIcons("[button=ftp://x]Get[/button]");
		expect(bad).toContain("Get");
		expect(bad).not.toContain("<a");
	});

	it("draws [icon] from Lucide, our osu! set and flags", () => {
		expect(withIcons("[icon=heart]")).toContain('<svg class="bio-icon"');
		expect(withIcons("a[icon=nope]b")).toContain("ab");
		expect(withIcons("[icon=mode-mania]")).toContain(OSU_ICONS["mode-mania"].body);
		expect(withIcons("[icon=flag-br]")).toContain(
			'<img class="bio-icon" src="/flags/br.svg" alt="">'
		);
		expect(withIcons("[icon=flag-zz]")).not.toContain("<img");
	});

	it("lists the Lucide icons a text needs, notice defaults included", () => {
		expect(bioIconNames("[icon=heart][notice type=info]x[/notice]")).toEqual(["heart", "info"]);
		expect(
			bioIconNames("[button=https://a.b icon=download]x[/button][icon=mode-osu][icon=flag-br]")
		).toEqual(["download"]);
	});

	it("knows every flag shipped in static/flags", () => {
		const shipped = readdirSync("static/flags")
			.filter((file) => file.endsWith(".svg"))
			.map((file) => file.slice(0, -".svg".length));
		expect([...FLAG_CODES].sort()).toEqual(shipped.sort());
	});

	it("renders 2000 nested notices in 60k of text in under 200 ms", () => {
		const input = "[notice]".repeat(2000) + "x".repeat(28000) + "[/notice]".repeat(2000);
		expect(input.length).toBeGreaterThan(60000);
		const t0 = performance.now();
		const html = withIcons(input);
		expect(performance.now() - t0).toBeLessThan(200);
		expect(balanced(html)).toBe(true);
	});
});

describe("review fixes", () => {
	it.each(["constructor", "__proto__", "toString"])(
		"treats %s as an unknown name, never throwing",
		(key) => {
			const html = render(
				`[color=${key}]x[/color][code lang=${key}]y[/code][icon=${key}][notice type=${key}]z[/notice]`
			);
			expect(html).not.toContain("undefined");
			expect(html).not.toContain("data-type");
			expect(html).toContain(`[color=${key}]x[/color]`);
		}
	);

	it("highlights hostile skin.ini quickly", () => {
		for (const body of ["a" + " ".repeat(59000), " \n".repeat(29000)]) {
			const t0 = performance.now();
			render(`[code lang=ini]${body}[/code]`);
			expect(performance.now() - t0).toBeLessThan(200);
		}
	});
});

describe("renderBio: source map for the editor's preview", () => {
	const icon = () => undefined;

	it("marks each rendered tag with where it starts in the text", () => {
		const text = "hi\n[notice]\n  [heading]A[/heading]\n  x [b]y[/b]\n[/notice]";
		const html = renderBio(text, { icon, sourceMap: true });
		for (const tag of ["[notice]", "[heading]", "[b]"]) {
			expect(html).toContain(`data-at="${text.indexOf(tag)}"`);
		}
	});

	it("leaves tags shown as typed unmarked, and adds nothing without the option", () => {
		expect(renderBio("[nope]x[/nope]", { icon, sourceMap: true })).not.toContain("data-at");
		expect(renderBio("[notice]x[/notice]", { icon })).not.toContain("data-at");
	});

	it("counts Windows line endings as one character, like the editor", () => {
		expect(renderBio("a\r\n[b]x[/b]", { icon, sourceMap: true })).toContain('data-at="2"');
	});
});
