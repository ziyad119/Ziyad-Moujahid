--[[
	Test de la version à coller (tools/bundle) : les 3 scripts seuls, dans un jeu vide avec le sol gris de Roblox.
	Utilisation : lune run tools/bundle && lune run tests/bundle
]]
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local process = require("@lune/process")
local task = require("@lune/task")
local env = require("./env")
local mocks = require("./mocks")
local client = require("./client_mocks")

-- Fabrique le jeu vide comme le ferait quelqu'un dans Studio.
local PLACE = "build/a-coller/test.rbxl"
local place = roblox.Instance.new("DataModel")
local function add(class, name, parent, file)
	local object = roblox.Instance.new(class)
	object.Name = name
	if file then
		object.Source = fs.readFile("build/a-coller/" .. file .. ".txt")
	end
	object.Parent = parent
	return object
end
add("Part", "Baseplate", place:GetService("Workspace"))
add("SpawnLocation", "SpawnLocation", place:GetService("Workspace"))
add("ModuleScript", "SkyFusion", place:GetService("ReplicatedStorage"), "1_SkyFusion")
add("Script", "Serveur", place:GetService("ServerScriptService"), "2_Serveur")
add("LocalScript", "Interface", add("StarterPlayerScripts", "StarterPlayerScripts", place:GetService("StarterPlayer")), "3_Interface")
fs.writeFile(PLACE, roblox.serializePlace(place))
local game = env.load(PLACE)
fs.removeFile(PLACE)
mocks.creatorId = 101
mocks.install(game)
mocks.speed = 60
local warnings, failures, checks = {}, 0, 0
env.onWarn = function(...)
	table.insert(warnings, table.concat({ ... }, " "))
end
local function check(name, condition, detail)
	checks += 1
	if not condition then
		failures += 1
		print("  ÉCHEC  " .. name .. (if detail ~= nil then "  -> " .. tostring(detail) else ""))
	end
end
local function wait(seconds)
	task.wait(seconds / mocks.speed)
end

local Workspace = game:GetService("Workspace")
env.run(game:GetService("ServerScriptService").Serveur)
check("carte construite", Workspace:FindFirstChild("SkyFusionMap") ~= nil)
check("sol gris retiré", Workspace:FindFirstChild("Baseplate") == nil and Workspace:FindFirstChild("SpawnLocation") == nil)
check("lumière réglée", game:GetService("Lighting"):FindFirstChildOfClass("Atmosphere") ~= nil)
local player = mocks.join(101)
client.install(game, player)
wait(3)
task.spawn(env.guard(function()
	env.run(game:GetService("StarterPlayer").StarterPlayerScripts.Interface)
end))
wait(8)
local gui = client.playerGui:FindFirstChild("SkyFusionUI")
check("interface créée", gui ~= nil, env.errors[1])
assert(gui, "pas d'interface")
local hud = gui:FindFirstChild("Hud")
check("écran principal", hud ~= nil and gui:FindFirstChild("Loading") == nil)
client.click(gui.Panel_Rewards.Sheet.Header.Close.Face)
wait(1)
for _, id in ipairs({ "Shop", "Creatures", "Index", "Fusion", "Rebirth", "Decoration", "Rewards", "Missions", "Codes", "Leaderboards", "Settings", "Admin" }) do
	local button = (hud.Menu:FindFirstChild(id) or hud.Side[id]).Hit
	client.click(button)
	wait(4)
	local panel = gui:FindFirstChild("Panel_" .. id)
	check("panneau " .. id, panel ~= nil and panel.Visible)
	client.click(button)
	wait(1)
end
for _, call in ipairs({
	{ "OpenBlock", "Common", 1 }, { "Admin", "money", { target = 101, amount = 1e6 } }, { "OpenBlock", "Common", 3 }, { "PlaceBest" },
	{ "Admin", "give", { target = 101, id = "pizzarino", variant = "Golden", level = 1, amount = 1 } }, { "RedeemCode", "SKYFUSION" },
	{ "Admin", "event", { id = "money", minutes = 1 } }, { "Admin", "event", { id = "boss", minutes = 1 } }, { "Admin", "event", { id = "invasion", minutes = 1 } },
	{ "Admin", "codes", { rarity = "OG", page = 1 } }, { "GoHome" },
}) do
	wait(3)
	local answer = mocks.request(player, table.unpack(call))
	check("action " .. call[1], answer.ok, answer.message)
end
wait(5)
check("boss sur la place", Workspace:FindFirstChild("Boss") ~= nil and hud.Boss.Visible)
client.running = false
mocks.onClose()
check("sauvegarde écrite", mocks.stores.SkyFusion_Players_v1.player_101 ~= nil)
check("aucune erreur", #env.errors == 0 and #warnings == 0, env.errors[1] or warnings[1])
print(string.format("%d vérifications, %d échec(s)", checks, failures))
process.exit(if failures == 0 then 0 else 1)
