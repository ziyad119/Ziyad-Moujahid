-- Couleurs et polices de toute l'interface.
local function hex(value)
	return Color3.fromHex(value)
end

local Theme = {
	ink = hex("2B1A12"), -- contours et textes foncés
	inkSoft = hex("6B4A36"),
	inkMute = hex("8F6F58"),
	white = hex("FFFFFF"),
	paper = hex("EFD9AE"),
	card = hex("FFF5DF"), -- cartes posées sur le papier
	wood = hex("8A5433"),
	woodDark = hex("5E3520"),
	cloud = hex("FFE7AE"),
	line = hex("5E3520"),
	track = hex("7B5A44"), -- fond des barres de progression
	sky = hex("3A8FD6"),
	skyDark = hex("225F96"),
	pink = hex("E5484D"),
	pinkDark = hex("9C2529"),
	gold = hex("F5B82E"),
	goldDark = hex("B5770F"),
	mint = hex("58B947"),
	mintDark = hex("357A2A"),
	violet = hex("8C5BC9"),
	violetDark = hex("5A3590"),
	orange = hex("EB7F35"),
	orangeDark = hex("A54C12"),
	gray = hex("B3A596"),
	grayDark = hex("7F7062"),
	red = hex("D93A33"),
	cash = hex("8BE86B"),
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
	light = { hex("FFF5DF"), hex("C8A97C"), Theme.ink },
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
