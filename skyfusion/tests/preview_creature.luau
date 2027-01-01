-- Aperçu de créatures : lune run tests/preview_creature sortie.json lapilion,nuagin Normal,Golden
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local env = require("./env")
local dump = require("./dump")
local game = env.load("build/SKYFUSION.rbxl")
local Factory = env.require(game:GetService("ReplicatedStorage").SkyFusion.CreatureFactory)
local parts = {}
local variants = string.split(process.args[3] or "Normal", ",")
for i, id in ipairs(string.split(process.args[2], ",")) do
	for j, variant in ipairs(variants) do
		local model = Factory.build(id, variant, { effects = false })
		local index = (i - 1) * #variants + j - 1
		for _, part in ipairs(dump.parts(model, roblox.CFrame.new(index % 6 * 9, math.floor(index / 6) * -10, 0))) do
			table.insert(parts, part)
		end
	end
end
fs.writeFile(process.args[1], serde.encode("json", parts))
