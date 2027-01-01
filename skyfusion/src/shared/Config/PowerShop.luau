--[[
	Power Shop.
	kind = "upgrade" : plusieurs niveaux (prix = price x growth ^ niveau)
	kind = "machine" : production fixe de SkyCoins par seconde (achat unique)
	kind = "equipment" : objet à équiper (emplacements hands, back, head)
	kind = "permanent" : avantage définitif (achat unique)
]]
local PowerShop = {}

PowerShop.Categories = {
	{ id = "upgrade", name = "Améliorations" },
	{ id = "machine", name = "Machines" },
	{ id = "equipment", name = "Équipements" },
	{ id = "permanent", name = "Permanents" },
}

PowerShop.List = {
	{ id = "extractor", kind = "upgrade", name = "Extracteur d'énergie", icon = "bolt", price = 600, growth = 1.75, max = 40, desc = "Produit de la force en continu, même sans machine.", effect = "extractor" },
	{ id = "forceMult", kind = "upgrade", name = "Multiplicateur de force", icon = "power", price = 1_500, growth = 1.9, max = 40, desc = "+10 % de force totale par niveau.", effect = "percent", step = 10 },
	{ id = "incomeMult", kind = "upgrade", name = "Multiplicateur de revenus", icon = "coin", price = 2_000, growth = 2, max = 40, desc = "+8 % de SkyCoins par seconde par niveau.", effect = "percent", step = 8 },
	{ id = "luck", kind = "upgrade", name = "Trèfle stellaire", icon = "clover", price = 10_000, growth = 2.6, max = 25, desc = "+2 % de chance dans les Lucky Blocks par niveau.", effect = "percent", step = 2 },
	{ id = "fusionSpeed", kind = "upgrade", name = "Accélérateur de fusion", icon = "fusion", price = 8_000, growth = 2.4, max = 15, desc = "Recharge -5 % et réussite +1 point par niveau.", effect = "percent", step = 5 },

	{ id = "turbine", kind = "machine", name = "Turbine à nuages", icon = "gear", price = 25_000, income = 120, desc = "Transforme le vent en SkyCoins." },
	{ id = "forge", kind = "machine", name = "Forge solaire", icon = "flame", price = 2_500_000, income = 9_000, rebirth = 1, desc = "Frappe des pièces avec la lumière du soleil." },
	{ id = "reactor", kind = "machine", name = "Réacteur à cristaux", icon = "gem", price = 350_000_000, income = 600_000, rebirth = 3, desc = "Fait vibrer les cristaux du ciel." },
	{ id = "stellar", kind = "machine", name = "Moteur stellaire", icon = "star", price = 60_000_000_000, income = 40_000_000, rebirth = 6, desc = "Une étoile entière au service de ta base." },

	{ id = "gloves1", kind = "equipment", slot = "hands", name = "Gants de brise", icon = "glove", price = 4_000, power = 40, percent = 5, color = Color3.fromRGB(92, 200, 255), desc = "Des gants légers qui poussent l'air." },
	{ id = "gloves2", kind = "equipment", slot = "hands", name = "Gants magnétiques", icon = "glove", price = 900_000, power = 2_500, percent = 15, color = Color3.fromRGB(255, 79, 139), desc = "Attirent l'énergie autour de toi." },
	{ id = "gloves3", kind = "equipment", slot = "hands", name = "Gants de supernova", icon = "glove", price = 2_000_000_000, power = 600_000, percent = 40, rebirth = 5, color = Color3.fromRGB(255, 200, 44), desc = "Chaque doigt contient une petite étoile." },
	{ id = "wings1", kind = "equipment", slot = "back", name = "Ailes de nuage", icon = "wings", price = 60_000, power = 300, percent = 8, color = Color3.fromRGB(255, 255, 255), desc = "Accessoire moelleux, effet garanti." },
	{ id = "wings2", kind = "equipment", slot = "back", name = "Ailes de cristal", icon = "wings", price = 45_000_000, power = 60_000, percent = 25, rebirth = 2, color = Color3.fromRGB(128, 236, 255), desc = "Taillées dans un seul cristal." },
	{ id = "wings3", kind = "equipment", slot = "back", name = "Ailes OG", icon = "wings", price = 90_000_000_000, power = 12_000_000, percent = 60, rebirth = 9, color = Color3.fromRGB(38, 226, 190), desc = "Exclusives : Rebirth 9 minimum." },
	{ id = "head1", kind = "equipment", slot = "head", name = "Halo d'apprenti", icon = "halo", price = 15_000, power = 90, percent = 5, color = Color3.fromRGB(255, 226, 120), desc = "Un anneau de lumière au-dessus de la tête." },
	{ id = "head2", kind = "equipment", slot = "head", name = "Couronne du ciel", icon = "crown", price = 300_000_000, power = 250_000, percent = 30, rebirth = 4, color = Color3.fromRGB(255, 200, 44), desc = "Réservée aux grands propriétaires." },

	{ id = "autoCollect", kind = "permanent", name = "Collecteur automatique", icon = "magnet", price = 150_000, desc = "Vide la réserve du collecteur toutes les 30 secondes." },
	{ id = "bigReserve", kind = "permanent", name = "Réserve XXL", icon = "chest", price = 1_200_000, desc = "Double la capacité de la réserve." },
	{ id = "offline", kind = "permanent", name = "Veilleuse", icon = "moon", price = 8_000_000, rebirth = 1, desc = "Double les gains quand tu es hors ligne." },
	{ id = "boots", kind = "permanent", name = "Bottes-comètes", icon = "boot", price = 35_000, desc = "+40 % de vitesse de déplacement." },
	{ id = "coach", kind = "permanent", name = "Coach cosmique", icon = "power", price = 20_000_000, rebirth = 2, desc = "Double la force gagnée sur les machines." },
}

PowerShop.ById = {}
for _, item in ipairs(PowerShop.List) do
	PowerShop.ById[item.id] = item
end

-- Force produite chaque seconde par l'extracteur selon son niveau.
function PowerShop.extractorPower(level)
	if level <= 0 then
		return 0
	end
	return math.floor(2 * level * 1.28 ^ (level - 1))
end

function PowerShop.price(item, level)
	if item.kind == "upgrade" then
		return math.floor(item.price * item.growth ^ (level or 0))
	end
	return item.price
end

return PowerShop
