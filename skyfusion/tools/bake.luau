-- Ajoute la carte déjà construite au fichier .rbxl, pour la voir directement dans Studio.
-- Utilisation : rojo build -o build/SKYFUSION.rbxl && lune run tools/bake
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local env = require("../tests/env")
local path = "build/SKYFUSION.rbxl"
local game = env.load(path)
local world = game:GetService("ServerScriptService").SkyFusionServer.World
local map = env.require(world.MapBuilder).build()
local parts = 0
for _, instance in map:GetDescendants() do
	if instance:IsA("BasePart") then
		parts += 1
	end
end
fs.writeFile(path, roblox.serializePlace(game))
print("Carte ajoutée :", parts, "pièces")
