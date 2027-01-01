local fs = require("@lune/fs")
local serde = require("@lune/serde")
local process = require("@lune/process")
local env = require("./env")
local dump = require("./dump")
local game = env.load("build/SKYFUSION.rbxl")
local world = game:GetService("ServerScriptService").SkyFusionServer.World
local BB = env.require(world.BaseBuilder)
local map = game:GetService("Workspace").SkyFusionMap
if process.args[2] then
	local D = env.require(game:GetService("ReplicatedStorage").SkyFusion.Config.Decorations)
	local F = env.require(game:GetService("ReplicatedStorage").SkyFusion.CreatureFactory)
	local C = env.require(game:GetService("ReplicatedStorage").SkyFusion.Config.Creatures)
	local themes = string.split(process.args[2], ",")
	for i, base in ipairs(map.Bases:GetChildren()) do
		local origin = base:GetAttribute("Origin")
		local rebirths = tonumber(process.args[3]) or (i - 1) * 3
		BB.buildGround(base, rebirths)
		BB.applyStyle(base, D.resolve({ theme = themes[(i - 1) % #themes + 1] }))
		local R = env.require(game:GetService("ReplicatedStorage").SkyFusion.Config.Rebirths)
		for s = 1, R.slots(rebirths) do
			local m = F.build(C.List[(s * 7 + i * 13) % #C.List + 1].id, "Normal", { effects = false })
			m:PivotTo(BB.slotCFrame(origin, s, rebirths))
			m.Parent = base
		end
	end
end
fs.writeFile(process.args[1], serde.encode("json", dump.parts(map)))
