-- Combat contre les créatures sauvages : bouton « Frapper » ou simple clic à côté d'elles. Le serveur calcule les dégâts.
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local ProximityPromptService = game:GetService("ProximityPromptService")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local NumberFormat = require(Shared.Util.NumberFormat)
local Net = require(script.Parent.Net)
local Notifier = require(script.Parent.Notifier)
local Sounds = require(script.Parent.Sounds)
local WorldFx = require(script.Parent.WorldFx)
local CreatureAnimator = require(script.Parent.CreatureAnimator)
local App = require(script.Parent.App)

local Fight = {}
local REACH = 17
local lastHit, lastMessage = 0, 0
local swing -- { personnage, piste }

-- Le geste du bras, avec l'animation d'épée fournie par Roblox.
local function playSwing()
	local character = Players.LocalPlayer.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	local animator = humanoid and humanoid:FindFirstChildOfClass("Animator")
	if not animator then
		return
	end
	if not swing or swing.character ~= character then
		local animation = Instance.new("Animation")
		animation.AnimationId = if humanoid.RigType == Enum.HumanoidRigType.R15 then "rbxassetid://522635514" else "rbxassetid://129967390"
		local ok, track = pcall(animator.LoadAnimation, animator, animation)
		swing = { character = character, track = if ok then track else nil }
	end
	if swing.track then
		swing.track:Play(0.05, 1, 1.6)
	end
end

local function find(number)
	for _, model in ipairs(CollectionService:GetTagged("Mob")) do
		if model:GetAttribute("MobId") == number then
			return model
		end
	end
	return nil
end

function Fight.hit(number)
	if os.clock() - lastHit < 0.17 then
		return
	end
	lastHit = os.clock()
	playSwing()
	local ok, _, message = Net.quiet("HitMob", number)
	if not ok and message and os.clock() - lastMessage > 2 then
		lastMessage = os.clock()
		Notifier.show(message, "error")
	end
end

-- La créature sauvage la plus proche, à portée de main.
function Fight.nearest()
	local here = WorldFx.characterPosition()
	local best, bestDistance = nil, REACH
	if here then
		for _, model in ipairs(CollectionService:GetTagged("Mob")) do
			local distance = (CreatureAnimator.position(model) - here).Magnitude
			if distance < bestDistance then
				best, bestDistance = model, distance
			end
		end
	end
	return best
end

local function strikeNearest()
	local model = not App.current and Fight.nearest()
	if model then
		Fight.hit(model:GetAttribute("MobId"))
	end
end

function Fight.start()
	ProximityPromptService.PromptTriggered:Connect(function(prompt, player)
		local number = prompt:GetAttribute("Mob")
		if number and player == Players.LocalPlayer then
			Fight.hit(number)
		end
	end)
	UserInputService.InputBegan:Connect(function(input, processed)
		if not processed and input.UserInputType == Enum.UserInputType.MouseButton1 then
			strikeNearest()
		end
	end)
	UserInputService.TouchTap:Connect(function(_, processed)
		if not processed then
			strikeNearest()
		end
	end)
end

-- ===== Réponses du serveur =====
function Fight.onHit(data)
	Sounds.play("Hit")
	local model = find(data.mob)
	if model then
		local position = CreatureAnimator.position(model) + Vector3.new(math.random(-15, 15) / 10, 4, 0)
		CreatureAnimator.hurt(model)
		WorldFx.floatText(position, "-" .. NumberFormat.short(data.damage), Color3.fromHex("FF5A4A"))
		WorldFx.burst(position, Color3.fromHex("FFB04D"), 8, 14)
	end
end

function Fight.onDown(data)
	Sounds.play(if data.caught then "Reveal" else "Coin")
	local position = WorldFx.characterPosition()
	if position then
		WorldFx.floatText(position + Vector3.new(0, 4, 0), "+" .. NumberFormat.money(data.amount), Color3.fromHex("FFD34D"))
		if data.caught then
			WorldFx.burst(position, Color3.fromHex("FFD34D"), 60, 26)
		end
	end
end

return Fight
