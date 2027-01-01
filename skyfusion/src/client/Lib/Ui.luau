-- Fabrique d'éléments d'interface : tous les panneaux utilisent ces briques.
local TweenService = game:GetService("TweenService")
local Workspace = game:GetService("Workspace")
local Theme = require(script.Parent.Theme)
local Icons = require(script.Parent.Icons)
local Sounds = require(script.Parent.Sounds)

local Ui = {}
Ui.Theme = Theme

-- ===== Base =====
local shortcuts = {
	Corner = function(object, value)
		local corner = Instance.new("UICorner")
		-- Coins à peine arrondis partout, sauf les vrais ronds.
		corner.CornerRadius = if type(value) == "number" then UDim.new(0, math.round(value * 0.45)) else value
		corner.Parent = object
	end,
	Stroke = function(object, value)
		local stroke = Instance.new("UIStroke")
		stroke.Color = value[1]
		stroke.Thickness = if value.text then value[2] or 2 else math.max(3, value[2] or 3)
		stroke.Transparency = value[3] or 0
		stroke.ApplyStrokeMode = if value.text then Enum.ApplyStrokeMode.Contextual else Enum.ApplyStrokeMode.Border
		stroke.Parent = object
	end,
	Gradient = function(object, value)
		local gradient = Instance.new("UIGradient")
		gradient.Color = ColorSequence.new(value[1], value[2])
		gradient.Rotation = value[3] or 90
		gradient.Parent = object
	end,
	Padding = function(object, value)
		local padding = Instance.new("UIPadding")
		local left, top, right, bottom = value, value, value, value
		if type(value) == "table" then
			left, top, right, bottom = value[1], value[2], value[3] or value[1], value[4] or value[2]
		end
		padding.PaddingLeft = UDim.new(0, left)
		padding.PaddingTop = UDim.new(0, top)
		padding.PaddingRight = UDim.new(0, right)
		padding.PaddingBottom = UDim.new(0, bottom)
		padding.Parent = object
	end,
}

function Ui.new(class, props)
	local object = Instance.new(class)
	if object:IsA("GuiObject") then
		object.BorderSizePixel = 0
	end
	local parent
	for key, value in pairs(props) do
		if key == "Parent" then
			parent = value
		elseif shortcuts[key] then
			shortcuts[key](object, value)
		else
			object[key] = value
		end
	end
	object.Parent = parent
	return object
end

-- Cadre : position et taille en pixels de référence { x, y, largeur, hauteur } ou UDim2.
function Ui.frame(parent, props)
	props.Parent = parent
	if props.BackgroundColor3 == nil and props.BackgroundTransparency == nil then
		props.BackgroundTransparency = 1
	end
	return Ui.new("Frame", props)
end

function Ui.text(parent, text, size, props)
	props = props or {}
	props.Parent = parent
	props.Text = text
	props.TextSize = size
	props.BackgroundTransparency = props.BackgroundTransparency or 1
	props.FontFace = props.FontFace or Theme.body
	props.TextColor3 = props.TextColor3 or Theme.ink
	props.TextXAlignment = props.TextXAlignment or Enum.TextXAlignment.Left
	props.TextYAlignment = props.TextYAlignment or Enum.TextYAlignment.Center
	if not props.TextWrapped then
		props.TextTruncate = Enum.TextTruncate.AtEnd
	end
	return Ui.new("TextLabel", props)
end

function Ui.title(parent, text, size, props)
	props = props or {}
	props.FontFace = Theme.title
	-- Un titre clair a toujours un gros contour noir.
	local color = props.TextColor3
	if color and not props.Stroke and color.R * 0.3 + color.G * 0.59 + color.B * 0.11 > 0.45 then
		props.Stroke = { Theme.ink, math.clamp(size * 0.09, 1.6, 5), text = true }
	end
	local label = Ui.text(parent, text, size, props)
	-- Cette police est dessinée trop haut dans sa ligne : on la redescend.
	if label.TextYAlignment == Enum.TextYAlignment.Center then
		Ui.new("UIPadding", { Parent = label, PaddingTop = UDim.new(0, math.round(size * 0.28)) })
	end
	return label
end

function Ui.list(parent, gap, horizontal, props)
	props = props or {}
	props.Padding = nil
	local layout = Instance.new("UIListLayout")
	layout.Padding = UDim.new(0, gap)
	layout.FillDirection = if horizontal then Enum.FillDirection.Horizontal else Enum.FillDirection.Vertical
	layout.SortOrder = Enum.SortOrder.LayoutOrder
	for key, value in pairs(props) do
		layout[key] = value
	end
	layout.Parent = parent
	return layout
end

function Ui.grid(parent, cellX, cellY, gap)
	local layout = Instance.new("UIGridLayout")
	layout.CellSize = UDim2.fromOffset(cellX, cellY)
	layout.CellPadding = UDim2.fromOffset(gap, gap)
	layout.SortOrder = Enum.SortOrder.LayoutOrder
	layout.Parent = parent
	return layout
end

function Ui.scroll(parent, props)
	props.Parent = parent
	props.BackgroundTransparency = props.BackgroundTransparency or 1
	props.ScrollBarThickness = 10
	props.ScrollBarImageColor3 = Theme.ink
	props.ScrollingDirection = Enum.ScrollingDirection.Y
	props.CanvasSize = UDim2.new()
	props.AutomaticCanvasSize = Enum.AutomaticSize.Y
	return Ui.new("ScrollingFrame", props)
end

-- Supprime le contenu sans toucher aux mises en page.
function Ui.clear(parent)
	for _, child in ipairs(parent:GetChildren()) do
		if child:IsA("GuiObject") then
			child:Destroy()
		end
	end
end

Ui.icon = Icons.draw

-- ===== Animations =====
function Ui.tween(object, seconds, goal, style, direction)
	local tween = TweenService:Create(object, TweenInfo.new(seconds, style or Enum.EasingStyle.Quad, direction or Enum.EasingDirection.Out), goal)
	tween:Play()
	return tween
end

-- ===== Mise à l'échelle selon l'écran =====
local fitted = {}
function Ui.viewport()
	local camera = Workspace.CurrentCamera
	return camera and camera.ViewportSize or Vector2.new(1280, 720)
end

function Ui.isSmall()
	local size = Ui.viewport()
	return size.Y < 560 or size.X < 760
end

local function applyFit(entry)
	local size = Ui.viewport()
	entry.scale.Scale = math.clamp(math.min((size.X - entry.marginX) / entry.width, (size.Y - entry.marginY) / entry.height), entry.min, entry.max)
end

-- Garde un cadre de taille fixe entièrement visible, du téléphone au grand écran.
function Ui.fit(frame, width, height, options)
	options = options or {}
	local scale = Instance.new("UIScale")
	scale.Parent = frame
	local entry = { scale = scale, width = width, height = height, min = options.min or 0.3, max = options.max or 1.35, marginX = options.marginX or 24, marginY = options.marginY or 24 }
	-- Oublie les cadres supprimés.
	for i = #fitted, 1, -1 do
		if not fitted[i].scale.Parent then
			table.remove(fitted, i)
		end
	end
	table.insert(fitted, entry)
	applyFit(entry)
	return scale
end

function Ui.refit()
	for i = #fitted, 1, -1 do
		if fitted[i].scale.Parent then
			applyFit(fitted[i])
		else
			table.remove(fitted, i)
		end
	end
end

-- ===== Boutons =====
--[[ Bouton en relief.
	options : text, style, size (UDim2), position, anchor, icon, textSize, onClick, order, corner
	Renvoie { root, setText, setStyle, setEnabled } ]]
function Ui.button(parent, options)
	local style = Theme.button[options.style or "sky"]
	local radius = options.corner or 14
	local root = Ui.frame(parent, {
		Name = "Button",
		Size = options.size,
		Position = options.position or UDim2.new(),
		AnchorPoint = options.anchor or Vector2.zero,
		LayoutOrder = options.order or 0,
		BackgroundColor3 = style[2],
		Corner = radius,
		Stroke = { Theme.ink, 3 },
		ZIndex = options.z or 1,
	})
	local face = Ui.new("TextButton", {
		Parent = root,
		Name = "Face",
		Size = UDim2.new(1, 0, 1, -5),
		BackgroundColor3 = style[1],
		AutoButtonColor = false,
		Text = "",
		Corner = radius,
	})
	local shine = Ui.frame(face, { Size = UDim2.fromScale(1, 0.46), BackgroundColor3 = Theme.white, BackgroundTransparency = 0.8, Corner = radius })
	local label, outline
	local content = Ui.frame(face, { Size = UDim2.fromScale(1, 1) })
	if options.icon then
		Ui.list(content, 8, true, { HorizontalAlignment = Enum.HorizontalAlignment.Center, VerticalAlignment = Enum.VerticalAlignment.Center })
		local iconSize = options.iconSize or 24
		Ui.icon(content, options.icon, { Size = UDim2.fromOffset(iconSize, iconSize), main = style[3], shade = style[2], accent = if options.style == "gold" then Theme.white else Theme.gold })
	end
	if options.text then
		local thickness = math.clamp((options.textSize or 20) * 0.1, 1.5, 3.5)
		label = Ui.title(content, options.text, options.textSize or 20, {
			Size = if options.icon then UDim2.new(0, 0, 1, 0) else UDim2.new(1, -12, 1, 0),
			Position = UDim2.fromOffset(if options.icon then 0 else 6, 0),
			AutomaticSize = if options.icon then Enum.AutomaticSize.X else Enum.AutomaticSize.None,
			TextColor3 = style[3],
			TextXAlignment = Enum.TextXAlignment.Center,
			LayoutOrder = 2,
			TextWrapped = false,
			Stroke = { Theme.ink, thickness, text = true },
		})
		outline = label:FindFirstChildOfClass("UIStroke")
		outline:SetAttribute("Full", thickness)
		outline.Thickness = if style[3] == Theme.white then thickness else 0
		if options.icon then
			label.TextTruncate = Enum.TextTruncate.None
		end
	end

	local button = { root = root, face = face, label = label, enabled = true }
	local function press(offset)
		Ui.tween(face, 0.07, { Position = UDim2.fromOffset(0, offset) })
	end
	face.MouseEnter:Connect(function()
		if button.enabled then
			Ui.tween(shine, 0.15, { BackgroundTransparency = 0.6 })
		end
	end)
	face.MouseLeave:Connect(function()
		Ui.tween(shine, 0.15, { BackgroundTransparency = 0.8 })
		press(0)
	end)
	face.MouseButton1Down:Connect(function()
		press(4)
	end)
	face.MouseButton1Up:Connect(function()
		press(0)
	end)
	local waiting = false
	face.Activated:Connect(function()
		if not button.enabled or waiting then
			return
		end
		Sounds.play("Click")
		waiting = true -- un seul traitement à la fois par bouton
		local ok, err = pcall(options.onClick)
		waiting = false
		if not ok then
			warn("[SKYFUSION] " .. tostring(err))
		end
	end)
	function button.setText(text)
		if label.Text ~= text then
			label.Text = text
		end
	end
	function button.setStyle(name)
		local new = Theme.button[name]
		root.BackgroundColor3 = new[2]
		face.BackgroundColor3 = new[1]
		if label then
			label.TextColor3 = new[3]
			outline.Thickness = if new[3] == Theme.white then outline:GetAttribute("Full") else 0
		end
	end
	local currentStyle = options.style or "sky"
	function button.setEnabled(enabled, styleName)
		currentStyle = styleName or currentStyle
		button.enabled = enabled
		button.setStyle(if enabled then currentStyle else "gray")
	end
	return button
end

-- Zone cliquable transparente posée sur une carte.
function Ui.hit(parent, onClick)
	local hit = Ui.new("TextButton", { Parent = parent, Name = "Hit", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Text = "", AutoButtonColor = false, ZIndex = 20 })
	hit.Activated:Connect(function()
		Sounds.play("Click")
		onClick()
	end)
	return hit
end

-- Onglets : entries = { { id, name } } ; renvoie une fonction select(id).
function Ui.tabs(parent, entries, options)
	local buttons = {}
	local bar = Ui.frame(parent, { Name = "Tabs", Size = options.size, Position = options.position or UDim2.new() })
	Ui.list(bar, 8, true, { VerticalAlignment = Enum.VerticalAlignment.Center })
	local current
	local function paint()
		for id, button in pairs(buttons) do
			button.setStyle(if id == current then (options.style or "sky") else "light")
		end
	end
	local function select(id, silent)
		if not buttons[id] then
			return
		end
		current = id
		paint()
		if not silent then
			options.onSelect(id)
		end
	end
	for i, entry in ipairs(entries) do
		buttons[entry.id] = Ui.button(bar, {
			text = entry.name, size = UDim2.new(0, entry.width or options.width or 130, 1, 0), textSize = options.textSize or 18, style = "light", order = i,
			onClick = function()
				select(entry.id)
			end,
		})
	end
	return select
end

-- Barre de progression ; renvoie set(valeur 0-1, texte).
function Ui.bar(parent, props, color)
	props.BackgroundColor3 = props.BackgroundColor3 or Theme.track
	props.Corner = 12
	props.Stroke = { Theme.ink, 3 }
	local textSize = props.TextSize or 15
	props.TextSize = nil
	color = color or Theme.mint
	local root = Ui.frame(parent, props)
	local fill = Ui.frame(root, { Size = UDim2.fromScale(0, 1), BackgroundColor3 = color, Corner = 12 })
	local label = Ui.title(root, "", textSize, { Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.white, ZIndex = 3 })
	return function(ratio, text)
		ratio = math.clamp(ratio, 0, 1)
		fill.Visible = ratio > 0.01
		Ui.tween(fill, 0.25, { Size = UDim2.fromScale(ratio, 1) })
		label.Text = text or ""
	end
end

-- Étiquette arrondie.
function Ui.chip(parent, text, color, props)
	props = props or {}
	local luminance = color.R * 0.3 + color.G * 0.59 + color.B * 0.11
	props.BackgroundColor3 = color
	props.BackgroundTransparency = 0
	props.Corner = 14
	props.Stroke = { Theme.ink, 3 }
	props.FontFace = Theme.strong
	props.TextColor3 = props.TextColor3 or (if luminance > 0.55 then Theme.ink else Theme.white)
	props.TextXAlignment = Enum.TextXAlignment.Center
	local size = props.TextSize or 14
	props.TextSize = nil
	local label = Ui.text(parent, text, size, props)
	-- Cette police est dessinée trop haut dans sa ligne : on la redescend.
	if label.TextYAlignment == Enum.TextYAlignment.Center then
		Ui.new("UIPadding", { Parent = label, PaddingTop = UDim.new(0, math.round(size * 0.28)) })
	end
	return label
end

-- Tuile colorée avec une icône.
function Ui.tile(parent, icon, color, props)
	props.BackgroundColor3 = color
	props.Corner = props.Corner or UDim.new(0.14, 0)
	props.Stroke = { Theme.ink, 3 }
	local tile = Ui.frame(parent, props)
	Ui.icon(tile, icon, { Size = UDim2.fromScale(0.78, 0.78), Position = UDim2.fromScale(0.5, 0.5), AnchorPoint = Vector2.new(0.5, 0.5), shade = color:Lerp(Theme.ink, 0.45) })
	return tile
end

return Ui
