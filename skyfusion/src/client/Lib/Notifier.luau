-- Notifications animées en haut de l'écran.
local Ui = require(script.Parent.Ui)
local Sounds = require(script.Parent.Sounds)
local Theme = Ui.Theme

local Notifier = {}
local holder
local order = 0
local recent = {}

local kinds = {
	info = { Theme.sky, "star" },
	success = { Theme.mint, "check" },
	error = { Theme.red, "close" },
	reward = { Theme.gold, "gift" },
	quest = { Theme.violet, "list" },
	event = { Theme.pink, "bolt" },
}

function Notifier.init(gui)
	holder = Ui.frame(gui, { Name = "Notifications", Size = UDim2.fromOffset(520, 300), Position = UDim2.new(0.5, 0, 0, 92), AnchorPoint = Vector2.new(0.5, 0), ZIndex = 50 })
	Ui.fit(holder, 900, 620, { max = 1.15, min = 0.62 })
	Ui.list(holder, 8, false, { HorizontalAlignment = Enum.HorizontalAlignment.Center })
end

function Notifier.show(text, kind)
	if not holder or type(text) ~= "string" then
		return
	end
	-- Un message identique ne s'empile pas.
	if recent[text] and recent[text].Parent then
		return
	end
	local style = kinds[kind] or kinds.info
	order += 1
	local toast = Ui.frame(holder, { Name = "Toast", Size = UDim2.fromOffset(500, 54), LayoutOrder = -order, BackgroundColor3 = Theme.white, Corner = 18, Stroke = { style[1], 3 } })
	local scale = Ui.new("UIScale", { Parent = toast, Scale = 0.6 })
	Ui.tile(toast, style[2], style[1], { Size = UDim2.fromOffset(38, 38), Position = UDim2.fromOffset(8, 8) })
	Ui.text(toast, text, 17, { Size = UDim2.new(1, -66, 1, -6), Position = UDim2.fromOffset(56, 3), TextWrapped = true, FontFace = Theme.strong })
	recent[text] = toast
	Ui.tween(scale, 0.25, { Scale = 1 }, Enum.EasingStyle.Back)
	Sounds.play(if kind == "reward" or kind == "quest" then "Coin" else "Notify")
	-- Quatre messages au maximum.
	local toasts = {}
	for _, child in ipairs(holder:GetChildren()) do
		if child.Name == "Toast" then
			table.insert(toasts, child)
		end
	end
	table.sort(toasts, function(a, b)
		return a.LayoutOrder < b.LayoutOrder
	end)
	for i = 5, #toasts do
		toasts[i]:Destroy()
	end
	task.delay(3.5 + #text * 0.02, function()
		if toast.Parent then
			Ui.tween(scale, 0.18, { Scale = 0 })
			task.wait(0.2)
			toast:Destroy()
		end
		recent[text] = nil
	end)
end

return Notifier
