-- Codes promotionnels. Ce module est côté serveur : les joueurs ne peuvent pas le lire.
-- `expires` (facultatif) = timestamp UTC après lequel le code ne marche plus.
return {
	SKYFUSION = { reward = { { type = "money", amount = 2_500 }, { type = "block", id = "Rare", amount = 2 } } },
	RELEASE = { reward = { { type = "block", id = "Epic", amount = 2 } } },
	WELCOME = { reward = { { type = "money", amount = 1_000 }, { type = "block", id = "Common", amount = 5 } } },
	FIRSTREBIRTH = { rebirth = 1, reward = { { type = "block", id = "Legendary", amount = 1 }, { type = "boost", kind = "income", mult = 2, seconds = 1_800 } } },
	LUCKYDAY = { reward = { { type = "boost", kind = "luck", mult = 2, seconds = 900 } } },
	OGSECRET = { reward = { { type = "boost", kind = "power", mult = 2, seconds = 1_800 }, { type = "block", id = "Epic", amount = 3 } } },
}
