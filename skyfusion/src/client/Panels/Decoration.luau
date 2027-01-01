-- Décoration de la base : thèmes complets et options par catégorie.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Decorations = require(Shared.Config.Decorations)
local Unlocks = require(Shared.Util.Unlocks)
local NumberFormat = require(Shared.Util.NumberFormat)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Theme = Ui.Theme

local categoryIcons = { floor = "grid", wall = "block", stairs = "podium", platform = "paw", trim = "brush", light = "star", statue = "crown", particles = "gem" }

-- Petit dessin d'une base avec les couleurs du thème.
local function miniature(parent, theme, x, y)
	local box = Ui.frame(parent, { Size = UDim2.fromOffset(112, 84), Position = UDim2.fromOffset(x, y), BackgroundColor3 = theme.light[1]:Lerp(Theme.white, 0.55), Corner = 16, ClipsDescendants = true })
	local function piece(px, py, w, h, color, corner)
		Ui.frame(box, { Size = UDim2.fromOffset(w, h), Position = UDim2.fromOffset(px, py), BackgroundColor3 = color, Corner = corner or 3 })
	end
	piece(16, 14, 80, 52, theme.wall[1])
	piece(8, 62, 96, 14, theme.floor[1])
	piece(16, 14, 80, 6, theme.trim[1])
	for i = 0, 2 do
		piece(22 + i * 25, 52, 18, 10, theme.platform[1], 5)
	end
	piece(72, 30, 20, 7, theme.stairs[1])
	piece(64, 37, 28, 7, theme.stairs[1])
end

return {
	id = "Decoration",
	title = "Décoration",
	icon = "brush",
	color = Theme.orange,
	lightText = false,
	build = function(body)
		local current = "themes"
		local side = Ui.frame(body, { Size = UDim2.fromOffset(196, 516) })
		Ui.list(side, 6)
		local scroll = Ui.scroll(body, { Size = UDim2.fromOffset(748, 516), Position = UDim2.fromOffset(212, 0) })
		Ui.new("UIPadding", { Parent = scroll, PaddingTop = UDim.new(0, 3), PaddingLeft = UDim.new(0, 3), PaddingBottom = UDim.new(0, 8) })
		local layout = Ui.grid(scroll, 360, 130, 12)
		local buttons, updaters = {}, {}

		local function status()
			for _, update in ipairs(updaters) do
				update()
			end
		end

		local function themeCard(order, theme)
			local card = Ui.frame(scroll, { Name = theme.id, LayoutOrder = order, BackgroundColor3 = Theme.white, Corner = 20 })
			local stroke = Ui.new("UIStroke", { Parent = card, Color = Theme.line, Thickness = 2 })
			miniature(card, theme, 12, 23)
			Ui.title(card, theme.name, 15.5, { Size = UDim2.fromOffset(224, 24), Position = UDim2.fromOffset(134, 10) })
			local desc = Ui.text(card, theme.desc or "", 14, { Size = UDim2.fromOffset(216, 38), Position = UDim2.fromOffset(134, 34), TextWrapped = true, TextColor3 = Theme.inkSoft, TextYAlignment = Enum.TextYAlignment.Top })
			local setBar, barRoot
			barRoot = Ui.frame(card, { Size = UDim2.fromOffset(212, 40), Position = UDim2.fromOffset(134, 78) })
			setBar = Ui.bar(barRoot, { Size = UDim2.new(1, 0, 0, 24), Position = UDim2.fromOffset(0, 8), TextSize = 14 }, Theme.gold)
			local button = Ui.button(card, { text = "", style = "orange", size = UDim2.fromOffset(212, 44), position = UDim2.fromOffset(134, 78), textSize = 18, onClick = function()
				Net.call("SetTheme", theme.id)
			end })
			table.insert(updaters, function()
				local owned = State.decor.themes[theme.id]
				local active = State.decor.current.theme == theme.id
				button.root.Visible = owned == true
				barRoot.Visible = not owned
				stroke.Color = if active then Theme.orange else Theme.line
				stroke.Thickness = if active then 5 else 2
				button.setText(if active then "Utilisé" else "Appliquer")
				button.setStyle(if active then "light" else "orange")
				if not owned then
					desc.Text = theme.unlock.text
					local value, goal = Unlocks.progress(theme.unlock, State.stats.rebirths, State.stats.lifetime, State.index.found)
					setBar(value / goal, NumberFormat.short(math.min(value, goal)) .. " / " .. NumberFormat.short(goal))
				else
					desc.Text = theme.desc or ""
				end
			end)
		end

		local function optionCard(order, category, option)
			local id = if option then option.id else "theme"
			local card = Ui.frame(scroll, { Name = id, LayoutOrder = order, BackgroundColor3 = Theme.white, Corner = 20 })
			local stroke = Ui.new("UIStroke", { Parent = card, Color = Theme.line, Thickness = 2 })
			local color = Theme.sky
			if option and type(option.value) == "table" then
				color = option.value[1]
			elseif option then
				color = Theme.violet
			end
			Ui.tile(card, categoryIcons[category], color, { Size = UDim2.fromOffset(92, 92), Position = UDim2.fromOffset(16, 19) })
			Ui.title(card, if option then option.name else "Style du thème", 20, { Size = UDim2.fromOffset(224, 28), Position = UDim2.fromOffset(124, 12) })
			local note = Ui.text(card, "", 15, { Size = UDim2.fromOffset(224, 22), Position = UDim2.fromOffset(124, 42), TextColor3 = Theme.inkSoft })
			local button = Ui.button(card, { text = "", style = "orange", size = UDim2.fromOffset(212, 46), position = UDim2.fromOffset(124, 72), textSize = 18, onClick = function()
				Net.call("SetDecor", category, id)
			end })
			table.insert(updaters, function()
				local chosen = State.decor.current[category]
				local active = chosen == id or (not option and chosen == nil)
				local owned = not option or State.decor.owned[id]
				stroke.Color = if active then Theme.orange else Theme.line
				stroke.Thickness = if active then 5 else 2
				note.Text = if not option then "Gratuit" elseif owned then "Possédé" else "À acheter une seule fois"
				if active then
					button.setText("Utilisé")
					button.setEnabled(true, "light")
				elseif owned then
					button.setText("Appliquer")
					button.setEnabled(true, "orange")
				else
					button.setText(NumberFormat.money(option.price))
					button.setEnabled(State.stats.money >= option.price, "mint")
				end
			end)
		end

		local function build()
			Ui.clear(scroll)
			updaters = {}
			scroll.CanvasPosition = Vector2.zero
			if current == "themes" then
				layout.CellSize = UDim2.fromOffset(360, 130)
				-- Les thèmes débloqués passent en premier.
				for i, theme in ipairs(Decorations.Themes) do
					themeCard(if State.decor.themes[theme.id] then i else i + 1000, theme)
				end
			else
				optionCard(0, current, nil)
				for i, option in ipairs(Decorations.Options[current]) do
					optionCard(i, current, option)
				end
			end
			for id, button in pairs(buttons) do
				button.setStyle(if id == current then "orange" else "light")
			end
			status()
		end

		local entries = { { id = "themes", name = "Thèmes" } }
		for _, category in ipairs(Decorations.Categories) do
			table.insert(entries, category)
		end
		for i, entry in ipairs(entries) do
			buttons[entry.id] = Ui.button(side, { text = entry.name, style = "light", size = UDim2.new(1, 0, 0, 51), textSize = 18, order = i, onClick = function()
				current = entry.id
				build()
			end })
		end
		return {
			refresh = function(changed)
				if changed == nil then
					build()
				elseif changed.decor or changed.stats or changed.index then
					status()
				end
			end,
		}
	end,
}
