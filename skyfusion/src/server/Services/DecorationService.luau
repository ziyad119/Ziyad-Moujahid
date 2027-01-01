-- DecorationService : thèmes et options de décoration de la base du joueur.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Decorations = require(Shared.Config.Decorations)
local Unlocks = require(Shared.Util.Unlocks)

local DecorationService = {}
local S

local categories = {}
for _, category in ipairs(Decorations.Categories) do
	categories[category.id] = true
end

local function unlockThemes(player, data)
	for _, theme in ipairs(Decorations.Themes) do
		if not data.themes[theme.id] then
			local current, goal = Unlocks.progress(theme.unlock, data.rebirths, data.stats, data.index)
			if current >= goal then
				data.themes[theme.id] = true
				S.StateService.dirty(player, "decor")
				S.StateService.notify(player, "Nouveau thème débloqué : " .. theme.name .. " !", "reward")
			end
		end
	end
end

local function setTheme(player, data, themeId)
	if not Decorations.ThemeById[themeId] then
		return false, "Thème inconnu."
	end
	unlockThemes(player, data)
	if not data.themes[themeId] then
		return false, Decorations.ThemeById[themeId].unlock.text .. " pour débloquer ce thème."
	end
	data.decor = { theme = themeId } -- un nouveau thème remplace les options choisies
	S.BaseService.applyDecor(player)
	S.StateService.dirty(player, "decor")
	return true, Decorations.ThemeById[themeId].name .. " appliquée."
end

-- optionId = "theme" : revient au style du thème pour cette catégorie.
local function setOption(player, data, category, optionId)
	if not categories[category] then
		return false, "Catégorie inconnue."
	end
	if optionId == "theme" then
		data.decor[category] = nil
	else
		local option = Decorations.OptionById[optionId]
		if not option or option.category ~= category then
			return false, "Décoration inconnue."
		end
		if not data.decorOwned[optionId] then
			if not S.EconomyService.spend(player, option.price) then
				return false, S.EconomyService.missing(data, option.price)
			end
			data.decorOwned[optionId] = true
		end
		data.decor[category] = optionId
	end
	S.BaseService.applyDecor(player)
	S.StateService.dirty(player, "decor")
	return true, "Décoration appliquée."
end

function DecorationService.Init(services)
	S = services
	local Check = S.SecurityService.Check
	S.SecurityService.handle("SetTheme", { rate = 2, burst = 4, args = { Check.text(40) } }, setTheme)
	S.SecurityService.handle("SetDecor", { rate = 3, burst = 6, args = { Check.text(20), Check.text(40) } }, setOption)
	S.StateService.register("decor", function(_, data)
		return { current = data.decor, themes = data.themes, owned = data.decorOwned }
	end)
end

function DecorationService.PlayerLoaded(player, data)
	unlockThemes(player, data)
end

function DecorationService.Start()
	while true do
		task.wait(4)
		for _, entry in ipairs(S.DataService.loaded()) do
			unlockThemes(entry.player, entry.data)
		end
	end
end

return DecorationService
