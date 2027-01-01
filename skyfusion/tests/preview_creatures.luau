local fs = require("@lune/fs")
local serde = require("@lune/serde")
local process = require("@lune/process")
local env = require("./env")
local dump = require("./dump")
local game = env.load("build/SKYFUSION.rbxl")
local shared = game:GetService("ReplicatedStorage").SkyFusion
local Creatures = env.require(shared.Config.Creatures)
local Variants = env.require(shared.Config.Variants)
local Factory = env.require(shared.CreatureFactory)
local CFrame = env.globals.CFrame
local out, max, total = {}, 0, 0
local cols = 14
for i, def in ipairs(Creatures.List) do
	local variant = process.args[2] or "Normal"
	local model = Factory.build(def.id, variant, { effects = false })
	local x, z = ((i - 1) % cols) * 9, math.floor((i - 1) / cols) * 12
	local parts = dump.parts(model, CFrame.new(x, 0, -z))
	max = math.max(max, #parts)
	total += #parts
	for _, p in ipairs(parts) do
		table.insert(out, p)
	end
end
print("creatures", #Creatures.List, "parts max", max, "moyenne", total / #Creatures.List)
fs.writeFile(process.args[1], serde.encode("json", out))
