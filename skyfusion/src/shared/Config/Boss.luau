-- Le boss : il a volé une Skyfusion, et ceux qui le battent peuvent la lui reprendre.
return {
	creature = "skyvoleur",
	name = "Le Skyvoleur",
	prize = "skyfusion_prime",
	position = Vector3.new(-78, 1.6, -153), -- son arène, au bord de la place
	scale = 3.4,
	every = 3600, -- secondes entre deux visites
	duration = 180,
	hits = 110, -- coups par joueur présent pour un débutant (un joueur fort en donne jusqu'à quatre fois moins)
	minHits = 5, -- coups à donner pour avoir une récompense
	distance = 46,
	-- Chances exactes, en %, pour chaque participant.
	chances = { creature = 4, skin = 1, prize = 0.1 },
}
