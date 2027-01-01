--[[
	UIController : point d'entrée du client.
	Il affiche l'état envoyé par le serveur et transmet les intentions du joueur ; il ne décide d'aucun gain.
]]
local Players = game:GetService("Players")
local Workspace = game:GetService("Workspace")
local StarterGui = game:GetService("StarterGui")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ProximityPromptService = game:GetService("ProximityPromptService")

if not game:IsLoaded() then
	game.Loaded:Wait()
end
-- La liste des joueurs de Roblox recouvrirait les boutons ; les classements du jeu la remplacent.
for _, core in ipairs({ Enum.CoreGuiType.PlayerList, Enum.CoreGuiType.Backpack }) do
	pcall(StarterGui.SetCoreGuiEnabled, StarterGui, core, false)
end

local gui = script:FindFirstAncestorOfClass("ScreenGui")
local Lib = script.Parent:WaitForChild("Lib")
local Panels = script.Parent:WaitForChild("Panels")
ReplicatedStorage:WaitForChild("SkyFusion")
ReplicatedStorage:WaitForChild("SkyFusionRemotes")
Workspace:WaitForChild("SkyFusionMap", 60)

local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Notifier = require(Lib.Notifier)
local Sounds = require(Lib.Sounds)
local App = require(Lib.App)
local Hud = require(Lib.Hud)
local Effects = require(Lib.Effects)
local WorldFx = require(Lib.WorldFx)
local Boards = require(Lib.Boards)
local CreatureAnimator = require(Lib.CreatureAnimator)
local NumberFormat = require(ReplicatedStorage.SkyFusion.Util.NumberFormat)
local Theme = Ui.Theme

-- ===== Écran de chargement =====
local loading = Ui.frame(gui, { Name = "Loading", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Theme.sky, ZIndex = 200 })
Ui.new("UIGradient", { Parent = loading, Rotation = 90, Color = ColorSequence.new(Color3.fromHex("FFFFFF"), Color3.fromHex("BFE6FF")) })
local loadingBox = Ui.frame(loading, { Size = UDim2.fromOffset(700, 240), Position = UDim2.fromScale(0.5, 0.5), AnchorPoint = Vector2.new(0.5, 0.5) })
Ui.fit(loadingBox, 760, 300)
Ui.title(loadingBox, "SKYFUSION", 104, { Size = UDim2.new(1, 0, 0, 130), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center, Stroke = { Theme.ink, 6, text = true } })
local loadingText = Ui.title(loadingBox, "Ta base arrive dans le ciel…", 28, { Size = UDim2.new(1, 0, 0, 40), Position = UDim2.fromOffset(0, 142), TextXAlignment = Enum.TextXAlignment.Center })

-- ===== Modules =====
Notifier.init(gui)
Effects.init(gui)
App.init(gui)
for _, module in ipairs(Panels:GetChildren()) do
	App.register(require(module))
end

-- ===== Messages du serveur =====
State.onChange(function(changed)
	if changed.settings then
		Sounds.enabled = State.settings.sounds
		Sounds.setMusic(State.settings.music)
	end
end)
Net.remotes.State.OnClientEvent:Connect(State.apply)
Net.remotes.Notify.OnClientEvent:Connect(Notifier.show)

local effects = {
	Collected = function(data)
		Sounds.play("Coin")
		local position = WorldFx.characterPosition()
		if position then
			WorldFx.floatText(position + Vector3.new(0, 3, 0), "+" .. NumberFormat.money(data.amount), Theme.gold)
			WorldFx.burst(position, Theme.gold, 30, 18)
		end
	end,
	Crystal = function(data)
		Sounds.play("Coin")
		local position = WorldFx.hideCrystal(data.id, data.cooldown)
		if position then
			WorldFx.floatText(position + Vector3.new(0, 4, 0), "+" .. NumberFormat.money(data.amount), Theme.gold)
			WorldFx.burst(position, Color3.fromHex("7DE3FF"), 34, 20)
		end
	end,
	Training = function(data)
		local position = WorldFx.characterPosition()
		if position then
			WorldFx.floatText(position + Vector3.new(math.random(-20, 20) / 10, 3.5, 0), "+" .. NumberFormat.short(data.amount) .. " force", Color3.fromHex("8FD4FF"))
		end
	end,
	FloorBuilt = function(data)
		WorldFx.buildFloor(data.base, data.floor)
	end,
	Rebirth = Effects.rebirth,
	Travel = function(data)
		Effects.travel(data.name)
	end,
	Leaderboards = State.setBoards,
}
Net.remotes.Effect.OnClientEvent:Connect(function(name, data)
	if effects[name] then
		effects[name](data)
	end
end)

-- ===== Bâtiments : les bornes ouvrent le panneau correspondant =====
ProximityPromptService.PromptTriggered:Connect(function(prompt, player)
	local panel = prompt:GetAttribute("Panel")
	if panel and player == Players.LocalPlayer then
		App.open(panel, { Tab = prompt:GetAttribute("Tab"), Focus = prompt:GetAttribute("Focus") })
	end
end)

-- ===== Adaptation à l'écran =====
local function watchCamera()
	local camera = Workspace.CurrentCamera
	if camera then
		camera:GetPropertyChangedSignal("ViewportSize"):Connect(Ui.refit)
		Ui.refit()
	end
end
Workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(watchCamera)
watchCamera()

-- ===== Démarrage =====
local started = os.clock()
while not State.ready do
	local ok, snapshot = Net.quiet("GetState")
	if ok then
		State.apply(snapshot)
	else
		if os.clock() - started > 15 then
			loadingText.Text = "Le serveur prépare encore ta sauvegarde…"
		end
		task.wait(1.5)
	end
end

Hud.build(gui)
WorldFx.start()
CreatureAnimator.start()
Boards.startWorld()

Ui.tween(loading, 0.6, { Position = UDim2.fromScale(0, -1.1) }, Enum.EasingStyle.Quint, Enum.EasingDirection.In)
task.delay(0.7, function()
	loading:Destroy()
end)
if not State.quests.login.claimed then
	task.delay(1.2, function()
		if not App.current then
			App.open("Rewards", { Tab = "login" })
		end
	end)
end
