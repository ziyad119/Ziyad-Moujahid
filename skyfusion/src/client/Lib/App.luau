-- Gestionnaire des panneaux : une fenêtre à la fois, avec en-tête, fermeture et animations communes.
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local NumberFormat = require(Shared.Util.NumberFormat)
local Ui = require(script.Parent.Ui)
local State = require(script.Parent.State)
local Theme = Ui.Theme

local App = { current = nil }
local WIDTH, HEIGHT = 1000, 620
App.BodyWidth = WIDTH - 40
App.BodyHeight = HEIGHT - 104

local gui, shade
local definitions = {}
local opened = {}

-- definition : { id, title, icon, color, build(body, app) → { refresh(changed), open(options) } }
function App.register(definition)
	definitions[definition.id] = definition
end

function App.init(screen)
	gui = screen
	shade = Ui.new("TextButton", { Parent = gui, Name = "Shade", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Theme.ink, BackgroundTransparency = 1, AutoButtonColor = false, Text = "", Visible = false, ZIndex = 20 })
	shade.Activated:Connect(App.close)
	State.onChange(function(changed)
		local entry = App.current and opened[App.current]
		if entry then
			if changed.stats then
				entry.money.Text = NumberFormat.money(State.stats.money)
			end
			entry.panel.refresh(changed)
		end
	end)
	UserInputService.InputBegan:Connect(function(input, processed)
		if not processed and input.KeyCode == Enum.KeyCode.Escape then
			App.close()
		end
	end)
end

local function create(definition)
	local holder = Ui.frame(gui, { Name = "Panel_" .. definition.id, Size = UDim2.fromOffset(WIDTH, HEIGHT), Position = UDim2.fromScale(0.5, 0.5), AnchorPoint = Vector2.new(0.5, 0.5), Visible = false, ZIndex = 30 })
	Ui.fit(holder, WIDTH, HEIGHT, { marginX = 44, marginY = 52, max = 1.4 })
	local sheet = Ui.new("TextButton", { Parent = holder, Name = "Sheet", Size = UDim2.fromScale(1, 1), BackgroundColor3 = definition.color:Lerp(Theme.white, 0.66), AutoButtonColor = false, Text = "", Corner = 30, Stroke = { Theme.ink, 6 }, Active = true })
	local scale = Ui.new("UIScale", { Parent = sheet, Scale = 1 })
	sheet.AnchorPoint = Vector2.new(0.5, 0.5)
	sheet.Position = UDim2.fromScale(0.5, 0.5)
	-- Le titre est un autocollant posé de travers, qui dépasse de la fenêtre.
	local header = Ui.frame(sheet, { Name = "Header", Size = UDim2.new(1, 0, 0, 78), BackgroundColor3 = definition.color, Corner = 30 })
	Ui.frame(header, { Size = UDim2.new(1, 0, 0, 24), Position = UDim2.new(0, 0, 1, -24), BackgroundColor3 = definition.color })
	Ui.frame(header, { Size = UDim2.new(1, 0, 0, 5), Position = UDim2.fromScale(0, 1), BackgroundColor3 = Theme.ink })
	Ui.icon(header, definition.icon, { Size = UDim2.fromOffset(92, 92), Position = UDim2.fromOffset(4, -22), Rotation = -9, ZIndex = 3, main = Theme.white, shade = definition.color:Lerp(Theme.ink, 0.5), accent = Theme.gold })
	Ui.title(header, definition.title, 46, { Size = UDim2.fromOffset(560, 70), Position = UDim2.fromOffset(104, 2), Rotation = -1.5, ZIndex = 3, TextColor3 = Theme.white })
	local purse = Ui.frame(header, { Name = "Purse", Size = UDim2.fromOffset(210, 46), Position = UDim2.new(1, -56, 0.5, 2), AnchorPoint = Vector2.new(1, 0.5), BackgroundColor3 = Theme.ink, Corner = 20 })
	Ui.icon(purse, "coin", { Size = UDim2.fromOffset(32, 32), Position = UDim2.fromOffset(8, 7), shade = Theme.goldDark })
	local money = Ui.title(purse, NumberFormat.money(State.stats.money), 24, { Size = UDim2.new(1, -58, 1, 0), Position = UDim2.fromOffset(48, 2), TextColor3 = Theme.cash })
	Ui.button(header, { icon = "close", iconSize = 30, style = "red", size = UDim2.fromOffset(62, 64), position = UDim2.new(1, 20, 0, -20), anchor = Vector2.new(1, 0), corner = 22, z = 4, onClick = App.close }).root.Name = "Close"
	local body = Ui.frame(sheet, { Name = "Body", Size = UDim2.fromOffset(App.BodyWidth, App.BodyHeight), Position = UDim2.fromOffset(20, 92) })
	return { holder = holder, scale = scale, money = money, panel = definition.build(body, App) }
end

function App.open(id, options)
	local definition = definitions[id]
	if not definition or not State.ready then
		return
	end
	if App.current and App.current ~= id then
		opened[App.current].holder.Visible = false
	end
	if not opened[id] then
		opened[id] = create(definition)
	end
	local entry = opened[id]
	local already = App.current == id
	App.current = id
	entry.money.Text = NumberFormat.money(State.stats.money)
	entry.panel.refresh(nil)
	if entry.panel.open then
		entry.panel.open(options or {})
	end
	entry.holder.Visible = true
	shade.Visible = true
	Ui.tween(shade, 0.2, { BackgroundTransparency = 0.5 })
	if not already then
		entry.scale.Scale = 0.86
		Ui.tween(entry.scale, 0.26, { Scale = 1 }, Enum.EasingStyle.Back)
	end
end

function App.toggle(id)
	if App.current == id then
		App.close()
	else
		App.open(id)
	end
end

function App.close()
	local id = App.current
	if not id then
		return
	end
	App.current = nil
	local entry = opened[id]
	Ui.tween(shade, 0.16, { BackgroundTransparency = 1 })
	Ui.tween(entry.scale, 0.14, { Scale = 0.86 })
	task.delay(0.14, function()
		if App.current == nil then
			shade.Visible = false
		end
		if App.current ~= id then
			entry.holder.Visible = false
		end
	end)
end

return App
