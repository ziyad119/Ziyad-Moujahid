-- Couleurs et polices de toute l'interface.
local function hex(value)
	return Color3.fromHex(value)
end

local Theme = {
	ink = hex("15122B"), -- contours et textes foncés
	inkSoft = hex("45416B"),
	inkMute = hex("6E6A96"),
	white = hex("FFFFFF"),
	paper = hex("FFF4D9"),
	cloud = hex("FFE7AE"),
	line = hex("15122B"),
	track = hex("3A3560"), -- fond des barres de progression
	sky = hex("1E9BFF"),
	skyDark = hex("0A5FB8"),
	pink = hex("FF3B6B"),
	pinkDark = hex("B00F3C"),
	gold = hex("FFC400"),
	goldDark = hex("C77A00"),
	mint = hex("2FD346"),
	mintDark = hex("0F8A2A"),
	violet = hex("9A3DFF"),
	violetDark = hex("5B12B8"),
	orange = hex("FF7A1A"),
	orangeDark = hex("B84600"),
	gray = hex("A3A1B5"),
	grayDark = hex("6B6982"),
	red = hex("F5222F"),
	cash = hex("6BFF5E"),
}

-- Styles de boutons : couleur, bord inférieur, texte.
Theme.button = {
	sky = { Theme.sky, Theme.skyDark, Theme.white },
	pink = { Theme.pink, Theme.pinkDark, Theme.white },
	gold = { Theme.gold, Theme.goldDark, Theme.white },
	mint = { Theme.mint, Theme.mintDark, Theme.white },
	violet = { Theme.violet, Theme.violetDark, Theme.white },
	orange = { Theme.orange, Theme.orangeDark, Theme.white },
	red = { Theme.red, hex("960A18"), Theme.white },
	gray = { Theme.gray, Theme.grayDark, Theme.white },
	light = { hex("FFFFFF"), hex("C9C4DE"), Theme.ink },
}

Theme.title = Font.new("rbxasset://fonts/families/LuckiestGuy.json")
Theme.body = Font.new("rbxasset://fonts/families/FredokaOne.json")
Theme.strong = Theme.body

-- Couleur d'une rareté lisible en texte sur fond clair.
function Theme.readable(color)
	local h, s, v = color:ToHSV()
	return Color3.fromHSV(h, math.min(1, s * 1.25 + 0.1), math.min(v, 0.62))
end

return Theme
