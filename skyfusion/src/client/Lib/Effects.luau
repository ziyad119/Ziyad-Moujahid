-- Grandes animations plein écran : ouverture de Lucky Blocks, fusion, Rebirth, voyage.
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local Formulas = require(Shared.Util.Formulas)
local NumberFormat = require(Shared.Util.NumberFormat)
local Ui = require(script.Parent.Ui)
local Preview = require(script.Parent.Preview)
local Sounds = require(script.Parent.Sounds)
local State = require(script.Parent.State)
local WorldFx = require(script.Parent.WorldFx)
local Theme = Ui.Theme

local Effects = {}
local gui
local active

function Effects.init(screen)
	gui = screen
end

-- Couche sombre commune ; renvoie le calque, la scène à l'échelle et une fonction de fermeture.
local function stage(color)
	if active then
		active()
	end
	local layer = Ui.new("TextButton", { Parent = gui, Name = "Stage", Size = UDim2.fromScale(1, 1), BackgroundColor3 = color or Theme.ink, BackgroundTransparency = 1, AutoButtonColor = false, Text = "", ZIndex = 100, Active = true })
	Ui.tween(layer, 0.25, { BackgroundTransparency = 0.06 })
	local scene = Ui.frame(layer, { Name = "Scene", Size = UDim2.fromOffset(1000, 600), Position = UDim2.fromScale(0.5, 0.5), AnchorPoint = Vector2.new(0.5, 0.5) })
	Ui.fit(scene, 1000, 600, { max = 1.3 })
	local closed = false
	local function close()
		if closed then
			return
		end
		closed = true
		active = nil
		Ui.tween(layer, 0.2, { BackgroundTransparency = 1 })
		scene.Visible = false
		task.delay(0.22, function()
			layer:Destroy()
		end)
	end
	active = close
	return layer, scene, close
end

-- Rayons lumineux derrière une créature.
local function rays(parent, color, size)
	local holder = Ui.frame(parent, { Name = "Rays", Size = UDim2.fromOffset(size, size), Position = UDim2.fromScale(0.5, 0.45), AnchorPoint = Vector2.new(0.5, 0.5), ZIndex = 1 })
	for i = 1, 8 do
		local ray = Ui.frame(holder, { Size = UDim2.new(1, 0, 0, size * 0.09), Position = UDim2.fromScale(0.5, 0.5), AnchorPoint = Vector2.new(0.5, 0.5), Rotation = i * 22.5, BackgroundColor3 = color, BackgroundTransparency = 0 })
		local gradient = Ui.new("UIGradient", { Parent = ray })
		gradient.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(0.5, 0.45), NumberSequenceKeypoint.new(1, 1) })
	end
	local connection
	connection = RunService.RenderStepped:Connect(function(dt)
		if not holder:IsDescendantOf(gui) then
			connection:Disconnect()
			return
		end
		holder.Rotation += dt * 24
	end)
	return holder
end

local function rarityLight(rarity)
	return if rarity.id == "Secret" then Color3.fromRGB(150, 120, 255) else rarity.color
end

-- Carte finale : créature, nom, rareté, revenus.
local function reveal(scene, result, x, width)
	local def = Creatures.ById[result.id]
	local rarity = Rarities.ById[def.rarity]
	local variant = Variants.ById[result.variant]
	local light = rarityLight(rarity)
	local card = Ui.frame(scene, { Name = "Reveal", Size = UDim2.fromOffset(width, 400), Position = UDim2.new(0, x, 0.47, 0), AnchorPoint = Vector2.new(0.5, 0.5) })
	local scale = Ui.new("UIScale", { Parent = card, Scale = 0.3 })
	rays(card, light, width * 1.45)
	local view = Preview.creature(card, result.id, result.variant, { Size = UDim2.fromOffset(width, width * 0.95), Position = UDim2.fromScale(0.5, 0.37), AnchorPoint = Vector2.new(0.5, 0.5), ZIndex = 3 }, true)
	view.ImageTransparency = 0
	Ui.title(card, def.name, 32, { Size = UDim2.new(1, 0, 0, 38), Position = UDim2.fromOffset(0, 284), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 4, Stroke = { Theme.ink, 3, text = true } })
	local label = if result.variant == "Normal" then rarity.name else rarity.name .. " · " .. variant.name
	Ui.chip(card, label, rarity.color, { Size = UDim2.fromOffset(math.min(width - 10, 220), 30), Position = UDim2.new(0.5, 0, 0, 326), AnchorPoint = Vector2.new(0.5, 0), TextSize = 18, ZIndex = 4 })
	local item = { id = result.id, variant = result.variant, level = 1 }
	Ui.title(card, NumberFormat.money(Formulas.creatureIncome(item)) .. "/s", 24, { Size = UDim2.new(1, 0, 0, 30), Position = UDim2.fromOffset(0, 362), TextColor3 = Theme.cash, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 4 })
	if result.isNew then
		Ui.chip(card, "NOUVEAU", Theme.pink, { Size = UDim2.fromOffset(104, 28), Position = UDim2.fromOffset(width / 2 + 30, 6), Rotation = 8, TextSize = 16, ZIndex = 6 })
	end
	Ui.tween(scale, 0.45, { Scale = 1 }, Enum.EasingStyle.Back)
	return Rarities.Index[rarity.id]
end

local function flash(layer, color)
	local white = Ui.frame(layer, { Size = UDim2.fromScale(1, 1), BackgroundColor3 = color or Theme.white, BackgroundTransparency = 0.1, ZIndex = 110 })
	Ui.tween(white, 0.45, { BackgroundTransparency = 1 })
	task.delay(0.5, function()
		white:Destroy()
	end)
end

-- options.again : fonction pour rouvrir le même bloc.
function Effects.openBlocks(blockId, results, options)
	options = options or {}
	local block = LuckyBlocks.ById[blockId]
	local layer, scene, close = stage()
	Ui.title(scene, block.name, 34, { Size = UDim2.new(1, 0, 0, 44), Position = UDim2.fromOffset(0, 4), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center })
	local count = #results
	local width = if count == 1 then 340 elseif count == 2 then 310 else 290
	local revealed = false
	local cubes = {}
	local function finish()
		if revealed then
			return
		end
		revealed = true
		for _, cube in ipairs(cubes) do
			cube:Destroy()
		end
		local best = 0
		flash(layer)
		for i, result in ipairs(results) do
			best = math.max(best, reveal(scene, result, 500 + (i - (count + 1) / 2) * (width + 24), width))
		end
		Sounds.play("Reveal")
		if best >= 5 then
			WorldFx.shake(0.5 + best * 0.1, 0.7)
			Sounds.play("Boom")
		end
		local buttons = Ui.frame(scene, { Name = "Actions", Size = UDim2.fromOffset(560, 62), Position = UDim2.new(0.5, 0, 1, -66), AnchorPoint = Vector2.new(0.5, 0) })
		Ui.list(buttons, 14, true, { HorizontalAlignment = Enum.HorizontalAlignment.Center })
		Ui.button(buttons, { text = "Continuer", style = "sky", size = UDim2.fromOffset(200, 60), textSize = 24, onClick = close })
		if options.again then
			Ui.button(buttons, {
				text = "Ouvrir encore x" .. count, style = "gold", size = UDim2.fromOffset(250, 60), textSize = 24, order = 2,
				onClick = function()
					close()
					options.again()
				end,
			})
		end
	end
	if not State.settings.effects then
		finish()
		return
	end
	for i = 1, count do
		local holder = Ui.frame(scene, { Name = "Cube", Size = UDim2.fromOffset(width, width), Position = UDim2.new(0, 500 + (i - (count + 1) / 2) * (width + 24), 0.5, 0), AnchorPoint = Vector2.new(0.5, 0.5) })
		local _, camera = Preview.block(holder, blockId, { Size = UDim2.fromScale(1, 1) })
		table.insert(cubes, holder)
		local started = os.clock()
		local connection
		connection = RunService.RenderStepped:Connect(function()
			local t = (os.clock() - started) / 1.5
			if revealed or not holder.Parent then
				connection:Disconnect()
				return
			end
			local energy = t * t
			Preview.aimBlock(camera, 0.5 + t * 3 + energy * 6, math.sin(t * 34 + i) * 0.28 * energy, 1 + energy * 0.35)
			holder.Rotation = math.sin(t * 50 + i * 2) * 7 * energy
		end)
	end
	local hint = Ui.text(scene, "Touche pour passer", 18, { Size = UDim2.new(1, 0, 0, 26), Position = UDim2.new(0, 0, 1, -40), TextColor3 = Theme.cloud, TextXAlignment = Enum.TextXAlignment.Center })
	Sounds.play("Whoosh")
	layer.Activated:Connect(function()
		hint.Visible = false
		finish()
	end)
	task.delay(1.5, function()
		if layer.Parent then
			hint.Visible = false
			finish()
		end
	end)
end

function Effects.fusion(data)
	local layer, scene, close = stage(Color3.fromRGB(54, 14, 60))
	local title = Ui.title(scene, "Fusion en cours…", 34, { Size = UDim2.new(1, 0, 0, 44), Position = UDim2.fromOffset(0, 4), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center })
	local done = false
	local orbiters = {}
	local core
	local function finish()
		if done then
			return
		end
		done = true
		for _, view in ipairs(orbiters) do
			view:Destroy()
		end
		if core then
			core:Destroy()
		end
		flash(layer, if data.upgraded then Theme.gold else Theme.white)
		title.Text = if data.discovered then "Recette secrète découverte !" elseif data.upgraded then "Rareté supérieure !" else "Fusion stable"
		title.TextColor3 = if data.discovered then Theme.gold elseif data.upgraded then Color3.fromRGB(125, 255, 170) else Theme.white
		local best = reveal(scene, data.result, 500, 340)
		Sounds.play("Reveal")
		if data.discovered or best >= 5 then
			Sounds.play("Boom")
			WorldFx.shake(1, 0.8)
		end
		local actions = Ui.frame(scene, { Size = UDim2.fromOffset(220, 62), Position = UDim2.new(0.5, 0, 1, -66), AnchorPoint = Vector2.new(0.5, 0) })
		Ui.button(actions, { text = "Continuer", style = "pink", size = UDim2.fromOffset(220, 60), textSize = 24, onClick = close })
	end
	if not State.settings.effects then
		finish()
		return
	end
	core = Ui.frame(scene, { Name = "Core", Size = UDim2.fromOffset(40, 40), Position = UDim2.fromScale(0.5, 0.5), AnchorPoint = Vector2.new(0.5, 0.5), BackgroundColor3 = Theme.pink, Corner = UDim.new(1, 0), ZIndex = 2, Stroke = { Theme.white, 6, 0.3 } })
	for _, item in ipairs(data.ingredients) do
		table.insert(orbiters, Preview.creature(scene, item.id, item.variant, { Size = UDim2.fromOffset(210, 210), AnchorPoint = Vector2.new(0.5, 0.5), ZIndex = 3 }))
	end
	local started = os.clock()
	local connection
	connection = RunService.RenderStepped:Connect(function()
		local t = math.min(1, (os.clock() - started) / 2)
		if done or not layer.Parent then
			connection:Disconnect()
			return
		end
		local radius = 210 * (1 - t ^ 3)
		for i, view in ipairs(orbiters) do
			local angle = i / #orbiters * math.pi * 2 + t * t * 15
			view.Position = UDim2.new(0.5, math.cos(angle) * radius * 1.35, 0.5, math.sin(angle) * radius * 0.85)
			view.Size = UDim2.fromOffset(210 * (1 - t ^ 4 * 0.7), 210 * (1 - t ^ 4 * 0.7))
		end
		local pulse = 40 + t * t * 190 + math.sin(t * 60) * 8
		core.Size = UDim2.fromOffset(pulse, pulse)
	end)
	Sounds.play("Whoosh")
	layer.Activated:Connect(finish)
	task.delay(2, function()
		if layer.Parent then
			finish()
		end
	end)
end

function Effects.rebirth(data)
	local layer, scene, close = stage(Color3.fromRGB(58, 36, 130))
	flash(layer, Theme.gold)
	rays(scene, Theme.gold, 900)
	local badge = Ui.tile(scene, "rebirth", Theme.violet, { Size = UDim2.fromOffset(150, 150), Position = UDim2.fromScale(0.5, 0.28), AnchorPoint = Vector2.new(0.5, 0.5), ZIndex = 3 })
	local scale = Ui.new("UIScale", { Parent = badge, Scale = 0.2 })
	Ui.tween(scale, 0.6, { Scale = 1 }, Enum.EasingStyle.Back)
	local function line(text, size, y, color)
		Ui.title(scene, text, size, { Size = UDim2.new(1, 0, 0, size + 10), Position = UDim2.fromOffset(0, y), TextColor3 = color, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 4, TextWrapped = true })
	end
	line("REBIRTH " .. data.rebirth, 62, 262, Theme.white)
	line(if data.newFloor then "Un nouvel étage apparaît sur ta base !" elseif data.rebirth <= 12 then "Une nouvelle place s'ouvre dans ta base !" else "Tes multiplicateurs augmentent encore !", 26, 344, Theme.gold)
	line("Récompense : " .. data.reward, 22, 392, Theme.cloud)
	Sounds.play("Reveal")
	Sounds.play("Boom")
	local actions = Ui.frame(scene, { Size = UDim2.fromOffset(240, 62), Position = UDim2.new(0.5, 0, 1, -110), AnchorPoint = Vector2.new(0.5, 0), ZIndex = 4 })
	Ui.button(actions, { text = "Voir ma base", style = "gold", size = UDim2.fromOffset(240, 62), textSize = 25, onClick = close })
end

-- Voile de nuages pendant un voyage.
function Effects.travel(name)
	local layer = Ui.frame(gui, { Name = "Travel", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Theme.cloud, BackgroundTransparency = 0, ZIndex = 90 })
	Ui.title(layer, name, 46, { Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 91 })
	Sounds.play("Whoosh")
	task.delay(0.7, function()
		for _, child in ipairs(layer:GetChildren()) do
			if child:IsA("TextLabel") then
				Ui.tween(child, 0.4, { TextTransparency = 1 })
			end
		end
		Ui.tween(layer, 0.5, { BackgroundTransparency = 1 })
		task.wait(0.55)
		layer:Destroy()
	end)
end

-- Grande annonce d'un admin.
function Effects.announce(data)
	local old = gui:FindFirstChild("Announce")
	if old then
		old:Destroy()
	end
	local holder = Ui.frame(gui, { Name = "Announce", Size = UDim2.fromOffset(600, 130), Position = UDim2.fromScale(0.5, 0.36), AnchorPoint = Vector2.new(0.5, 0.5), ZIndex = 95 })
	Ui.fit(holder, 900, 620, { max = 1.2, min = 0.5 })
	local box = Ui.frame(holder, { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Theme.red, Corner = 20, Rotation = -1.2, Stroke = { Theme.ink, 6 } })
	local scale = Ui.new("UIScale", { Parent = box, Scale = 0.3 })
	Ui.title(box, "ADMIN " .. data.from, 24, { Size = UDim2.new(1, -40, 0, 34), Position = UDim2.fromOffset(20, 8), TextColor3 = Theme.gold, TextXAlignment = Enum.TextXAlignment.Center })
	Ui.title(box, data.text, 27, { Size = UDim2.new(1, -40, 1, -52), Position = UDim2.fromOffset(20, 42), TextColor3 = Theme.white, TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center })
	Ui.tween(scale, 0.35, { Scale = 1 }, Enum.EasingStyle.Back)
	Sounds.play("Reveal")
	task.delay(7, function()
		if holder.Parent then
			holder:Destroy()
		end
	end)
end

return Effects
