-- Événements temporaires : identiques sur tous les serveurs, calculés à partir de l'heure UTC.
local Events = {}

Events.PeriodSeconds = 1200 -- un événement toutes les 20 minutes
Events.DurationSeconds = 300

Events.List = {
	{ id = "gold", name = "Ruée vers l'or", desc = "Revenus x2", income = 2, color = Color3.fromRGB(255, 200, 44) },
	{ id = "force", name = "Orage d'énergie", desc = "Force des machines x3", training = 3, color = Color3.fromRGB(92, 140, 255) },
	{ id = "luck", name = "Ciel porte-bonheur", desc = "Chance x1,5", luck = 1.5, color = Color3.fromRGB(61, 220, 132) },
	{ id = "fusion", name = "Labo en surchauffe", desc = "Recharge des fusions divisée par 2", fusionCooldown = 0.5, color = Color3.fromRGB(255, 79, 139) },
	{ id = "crystals", name = "Pluie de cristaux", desc = "Cristaux x3", crystals = 3, color = Color3.fromRGB(125, 227, 255) },
}

-- Renvoie l'événement actif (ou nil) et le temps restant, ou le temps avant le prochain.
function Events.at(now)
	local epoch = math.floor(now / Events.PeriodSeconds)
	local elapsed = now - epoch * Events.PeriodSeconds
	local event = Events.List[(epoch * 7 + math.floor(epoch / 5)) % #Events.List + 1]
	if elapsed < Events.DurationSeconds then
		return event, Events.DurationSeconds - elapsed
	end
	return nil, Events.PeriodSeconds - elapsed
end

return Events
