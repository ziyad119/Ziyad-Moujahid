-- Couleurs et polices de toute l'interface.
local function hex(value)
	return Color3.fromHex(value)
end

local Theme = {
	ink = hex("1B2050"),
	inkSoft = hex("5B648F"),
	inkMute = hex("7A83AB"),
	white = hex("FFFFFF"),
	paper = hex("F4F9FF"),
	cloud = hex("E3EFFC"),
	line = hex("CBDDF2"),
	sky = hex("2FA8F5"),
	skyDark = hex("1673BE"),
	pink = hex("F5427F"),
	pinkDark = hex("B81F58"),
	gold = hex("FFC93C"),
	goldDark = hex("D18F00"),
	mint = hex("35D07F"),
	mintDark = hex("14934F"),
	violet = hex("7C4DFF"),
	violetDark = hex("4F26C4"),
	orange = hex("FF8A2B"),
	orangeDark = hex("C85A00"),
	gray = hex("AEBBD3"),
	grayDark = hex("8593B0"),
	red = hex("E8404A"),
}

-- Styles de boutons : couleur, bord inférieur, texte.
Theme.button = {
	sky = { Theme.sky, Theme.skyDark, Theme.white },
	pink = { Theme.pink, Theme.pinkDark, Theme.white },
	gold = { Theme.gold, Theme.goldDark, Theme.ink },
	mint = { Theme.mint, Theme.mintDark, Theme.ink },
	violet = { Theme.violet, Theme.violetDark, Theme.white },
	orange = { Theme.orange, Theme.orangeDark, Theme.ink },
	gray = { Theme.gray, Theme.grayDark, Theme.ink },
	light = { Color3.fromHex("E2EBFB"), Color3.fromHex("B9CBEA"), Theme.ink },
}

Theme.title = Font.new("rbxasset://fonts/families/FredokaOne.json")
Theme.body = Font.new("rbxasset://fonts/families/Nunito.json", Enum.FontWeight.Bold)
Theme.strong = Font.new("rbxasset://fonts/families/Nunito.json", Enum.FontWeight.ExtraBold)

-- Couleur d'une rareté lisible en texte sur fond clair.
function Theme.readable(color)
	local h, s, v = color:ToHSV()
	return Color3.fromHSV(h, math.min(1, s * 1.25 + 0.1), math.min(v, 0.62))
end

return Theme
