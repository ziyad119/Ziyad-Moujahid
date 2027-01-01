-- Événements « Admin Abuse » lancés depuis le panneau admin. Les multiplicateurs s'ajoutent à l'événement normal.
local AdminEvents = {}
local rgb = Color3.fromRGB

AdminEvents.List = {
	{ id = "money", name = "Argent x5", icon = "coin", color = rgb(255, 196, 0), income = 5 },
	{ id = "luck", name = "Chance x3", icon = "clover", color = rgb(40, 200, 90), luck = 3 },
	{ id = "force", name = "Force x10", icon = "power", color = rgb(40, 140, 255), training = 10 },
	{ id = "crystals", name = "Cristaux x10", icon = "gem", color = rgb(0, 200, 225), crystals = 10 },
	{ id = "fusion", name = "Fusion express", icon = "fusion", color = rgb(150, 70, 255), fusionCooldown = 0.1 },
	{ id = "speed", name = "Super vitesse", icon = "boot", color = rgb(255, 120, 20), speed = 2.5 },
	{ id = "moon", name = "Gravité lunaire", icon = "moon", color = rgb(70, 80, 170), gravity = 45 },
	{ id = "giant", name = "Joueurs géants", icon = "star", color = rgb(235, 50, 80), scale = 2.5 },
	{ id = "sunset", name = "Ciel arc-en-ciel", icon = "halo", color = rgb(240, 90, 200), sky = true },
}
-- Effets immédiats, sans durée.
AdminEvents.Instant = {
	{ id = "boss", name = "Appeler le boss", icon = "crown", color = rgb(215, 20, 40) },
	{ id = "invasion", name = "Invasion de brainrots", icon = "paw", color = rgb(255, 110, 30) },
	{ id = "blocks", name = "Pluie de Lucky Blocks", icon = "block", color = rgb(255, 180, 0) },
}
AdminEvents.ById = {}
for _, list in ipairs({ AdminEvents.List, AdminEvents.Instant }) do
	for _, event in ipairs(list) do
		AdminEvents.ById[event.id] = event
	end
end

return AdminEvents
