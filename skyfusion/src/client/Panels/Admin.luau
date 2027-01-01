--[[
	Panneau admin. Il ne s'affiche que pour les admins, et le serveur vérifie encore chaque commande (AdminService).
]]
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local AdminEvents = require(Shared.Config.AdminEvents)
local Creatures = require(Shared.Config.Creatures)
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local PromoCodes = require(Shared.Config.PromoCodes)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)
local RewardText = require(Shared.Util.RewardText)
local NumberFormat = require(Shared.Util.NumberFormat)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Preview = require(Lib.Preview)
local Theme = Ui.Theme

local units = { K = 1e3, M = 1e6, B = 1e9, T = 1e12, QA = 1e15, QI = 1e18, SX = 1e21 }

-- « 2,5M » → 2500000
local function number(text)
	local digits, unit = string.match(string.upper((string.gsub(string.gsub(text, "%s", ""), ",", "."))), "^%$?([%d%.]+)(%a*)$")
	local value = tonumber(digits)
	if not value or (unit ~= "" and not units[unit]) then
		return nil
	end
	return value * (units[unit] or 1)
end

local function field(parent, name, placeholder, x, y, width, text)
	return Ui.new("TextBox", {
		Parent = parent, Name = name, Size = UDim2.fromOffset(width, 44), Position = UDim2.fromOffset(x, y), BackgroundColor3 = Theme.white,
		Text = text or "", PlaceholderText = placeholder, PlaceholderColor3 = Theme.grayDark, TextColor3 = Theme.ink, FontFace = Theme.body, TextSize = 19,
		ClearTextOnFocus = false, Corner = 14, Stroke = { Theme.ink, 3 },
	})
end

-- Bouton qui passe d'un choix au suivant.
local function cycle(parent, entries, x, y, width)
	local index, button = 1, nil
	button = Ui.button(parent, { text = entries[1].name, style = "light", size = UDim2.fromOffset(width, 46), position = UDim2.fromOffset(x, y), textSize = 17, onClick = function()
		index = index % #entries + 1
		button.setText(entries[index].name)
	end })
	return function()
		return entries[index].id
	end
end

return {
	id = "Admin",
	title = "Admin",
	icon = "shield",
	color = Theme.red,
	build = function(body)
		local info = { players = {}, journal = {} }
		local target = 0
		local current = "players"
		local paint, load

		local function send(command, payload)
			payload = payload or {}
			if payload.target == nil then
				payload.target = target
			end
			local ok, result = Net.call("Admin", command, payload)
			task.spawn(load)
			return ok, result
		end
		local function nameOf(id)
			for _, player in ipairs(info.players) do
				if player.id == id then
					return player.name
				end
			end
			return "tout le monde"
		end

		-- ===== Colonne des joueurs, commune aux deux premiers onglets =====
		local side = Ui.frame(body, { Name = "Targets", Size = UDim2.fromOffset(212, 452), Position = UDim2.fromOffset(4, 62) })
		Ui.list(side, 9)
		local targetButtons = {}
		for i = 0, 6 do
			targetButtons[i] = Ui.button(side, { text = "", style = "light", size = UDim2.new(1, 0, 0, 52), textSize = 18, order = i, onClick = function()
				target = if i == 0 then 0 else info.players[i].id
				paint()
			end })
			targetButtons[i].root.Name = "Target" .. i
		end

		local pages = {}
		local function page(id, wide)
			pages[id] = Ui.frame(body, { Name = id, Size = UDim2.fromOffset(if wide then 952 else 724, 452), Position = UDim2.fromOffset(if wide then 4 else 232, 62), Visible = false })
			return pages[id]
		end

		-- ===== Joueurs =====
		local players = page("players")
		local sheet = Ui.frame(players, { Size = UDim2.fromOffset(720, 66), BackgroundColor3 = Theme.ink, Corner = 18 })
		local who = Ui.title(sheet, "", 25, { Size = UDim2.fromOffset(300, 34), Position = UDim2.fromOffset(16, 5), TextColor3 = Theme.gold })
		local resume = Ui.title(sheet, "", 17, { Size = UDim2.fromOffset(690, 24), Position = UDim2.fromOffset(16, 37), TextColor3 = Theme.white })
		local function line(y, title)
			local row = Ui.frame(players, { Size = UDim2.fromOffset(720, 62), Position = UDim2.fromOffset(0, y), BackgroundColor3 = Theme.white, Corner = 16, Stroke = { Theme.line, 3 } })
			Ui.title(row, title, 19, { Size = UDim2.fromOffset(110, 62), Position = UDim2.fromOffset(14, 1) })
			return row
		end
		local row = line(78, "Argent")
		local amount = field(row, "MoneyBox", "ex : 10M", 124, 9, 210)
		local function money(set)
			send("money", { amount = number(amount.Text), set = set })
		end
		Ui.button(row, { text = "Donner", style = "mint", size = UDim2.fromOffset(170, 48), position = UDim2.fromOffset(348, 8), textSize = 20, onClick = function()
			money(false)
		end })
		Ui.button(row, { text = "Mettre à", style = "gold", size = UDim2.fromOffset(170, 48), position = UDim2.fromOffset(534, 8), textSize = 20, onClick = function()
			money(true)
		end })
		row = line(150, "Rebirths")
		local rebirths = field(row, "RebirthBox", "0 à 200", 124, 9, 210)
		Ui.button(row, { text = "Mettre", style = "violet", size = UDim2.fromOffset(170, 48), position = UDim2.fromOffset(348, 8), textSize = 20, onClick = function()
			send("rebirths", { amount = number(rebirths.Text) })
		end })
		row = line(222, "Blocs")
		local blockNames = {}
		for _, block in ipairs(LuckyBlocks.List) do
			table.insert(blockNames, { id = block.id, name = Rarities.ById[block.id].name })
		end
		local blockId = cycle(row, blockNames, 124, 8, 130)
		local blockAmount = field(row, "BlockBox", "1", 266, 9, 68, "1")
		Ui.button(row, { text = "Offrir", style = "pink", size = UDim2.fromOffset(170, 48), position = UDim2.fromOffset(348, 8), textSize = 20, onClick = function()
			send("blocks", { id = blockId(), amount = number(blockAmount.Text) })
		end })
		row = line(294, "Bonus x2")
		local kind = cycle(row, { { id = "income", name = "Argent" }, { id = "power", name = "Force" }, { id = "luck", name = "Chance" } }, 124, 8, 130)
		local minutes = field(row, "BoostBox", "min", 266, 9, 68, "10")
		Ui.button(row, { text = "Activer", style = "orange", size = UDim2.fromOffset(170, 48), position = UDim2.fromOffset(348, 8), textSize = 20, onClick = function()
			send("boost", { kind = kind(), minutes = number(minutes.Text) })
		end })
		local actions = Ui.frame(players, { Size = UDim2.fromOffset(724, 84), Position = UDim2.fromOffset(0, 368) })
		Ui.list(actions, 9, true)
		local function action(order, text, style, command, payload, confirm)
			local armed, button = false, nil
			button = Ui.button(actions, { text = text, style = style, size = UDim2.fromOffset(112, 54), textSize = 18, order = order, onClick = function()
				if confirm and not armed then
					armed = true
					button.setText("Sûr ?")
					task.delay(4, function()
						armed = false
						button.setText(text)
					end)
					return
				end
				armed = false
				button.setText(text)
				send(command, table.clone(payload))
			end })
		end
		action(1, "Aller voir", "sky", "move", { bring = false })
		action(2, "Faire venir", "sky", "move", { bring = true })
		action(3, "Geler", "light", "freeze", {})
		action(4, "Exclure", "orange", "kick", {}, true)
		action(5, "Ban 1 jour", "red", "ban", { days = 1 }, true)
		action(6, "Ban à vie", "red", "ban", { days = 0 }, true)

		-- ===== Brainrots : donner ou lâcher sur la place =====
		local spawner = page("spawn")
		local chosen, variantId, filter = "tostino", "Normal", "Brainrots"
		local search = field(spawner, "SearchBox", "Chercher un nom…", 0, 0, 240)
		local list = Ui.scroll(spawner, { Name = "Creatures", Size = UDim2.fromOffset(414, 330), Position = UDim2.fromOffset(0, 112) })
		Ui.new("UIPadding", { Parent = list, PaddingTop = UDim.new(0, 4), PaddingLeft = UDim.new(0, 4), PaddingBottom = UDim.new(0, 8) })
		Ui.grid(list, 91, 96, 8)
		local filters = { { id = "Brainrots", name = "Brainrots" }, { id = "All", name = "Toutes" } }
		for _, rarity in ipairs(Rarities.List) do
			table.insert(filters, { id = rarity.id, name = rarity.name })
		end
		local card = Ui.frame(spawner, { Name = "Chosen", Size = UDim2.fromOffset(290, 446), Position = UDim2.fromOffset(430, 2), BackgroundColor3 = Theme.white, Corner = 20, Stroke = { Theme.line, 3 } })
		local plate = Ui.frame(card, { Size = UDim2.new(1, 0, 0, 138), BackgroundColor3 = Theme.sky, Corner = 20 })
		local chosenName = Ui.title(card, "", 21, { Size = UDim2.new(1, -10, 0, 28), Position = UDim2.fromOffset(5, 122), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 5 })
		local chips = Ui.frame(card, { Size = UDim2.fromOffset(266, 144), Position = UDim2.fromOffset(12, 158) })
		Ui.grid(chips, 129, 28, 8)
		local view, paintChosen
		local variantChips = {}
		for i, variant in ipairs(Variants.List) do
			local chip = Ui.chip(chips, variant.name, variant.color, { LayoutOrder = i, TextSize = 15 })
			variantChips[variant.id] = chip
			Ui.hit(chip, function()
				variantId = variant.id
				paintChosen()
			end)
		end
		Ui.text(card, "Niveau", 16, { Size = UDim2.fromOffset(60, 44), Position = UDim2.fromOffset(14, 300) })
		local level = field(card, "LevelBox", "1", 74, 300, 58, "1")
		Ui.text(card, "Combien", 16, { Size = UDim2.fromOffset(70, 44), Position = UDim2.fromOffset(146, 300) })
		local count = field(card, "CountBox", "1", 218, 300, 58, "1")
		local give = Ui.button(card, { text = "", style = "mint", size = UDim2.fromOffset(262, 42), position = UDim2.fromOffset(14, 350), textSize = 17, onClick = function()
			send("give", { id = chosen, variant = variantId, level = number(level.Text), amount = number(count.Text) })
		end })
		Ui.button(card, { text = "Lâcher sur la place", style = "orange", size = UDim2.fromOffset(262, 42), position = UDim2.fromOffset(14, 396), textSize = 17, onClick = function()
			send("wild", { id = chosen, variant = variantId, amount = number(count.Text) })
		end })
		function paintChosen()
			local def = Creatures.ById[chosen]
			if view then
				view:Destroy()
			end
			view = Preview.creature(card, chosen, variantId, { Size = UDim2.fromOffset(270, 124), Position = UDim2.fromOffset(10, 4), ZIndex = 3 }, true)
			plate.BackgroundColor3 = Rarities.ById[def.rarity].color
			chosenName.Text = def.name
			give.setText("Donner à " .. nameOf(target))
			for id, chip in pairs(variantChips) do
				chip.Text = (if id == variantId then "> " else "") .. Variants.ById[id].name
				chip.BackgroundTransparency = if id == variantId then 0 else 0.55
			end
		end
		local function paintList()
			Ui.clear(list)
			list.CanvasPosition = Vector2.zero
			local wanted = string.lower(search.Text)
			for _, def in ipairs(Creatures.List) do
				local match = if wanted ~= "" then string.find(string.lower(def.name), wanted, 1, true) ~= nil else filter == "All" or def.rarity == filter or (filter == "Brainrots" and def.brainrot)
				if match then
					local cell = Ui.frame(list, { Name = def.id, LayoutOrder = def.order, BackgroundColor3 = Rarities.ById[def.rarity].color, Corner = 14, Stroke = { Theme.line, 3 } })
					Preview.creature(cell, def.id, "Normal", { Size = UDim2.fromOffset(86, 68), Position = UDim2.fromOffset(2, 2) })
					Ui.title(cell, def.short, 14, { Size = UDim2.new(1, -4, 0, 22), Position = UDim2.new(0, 2, 1, -24), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center })
					Ui.hit(cell, function()
						chosen = def.id
						paintChosen()
					end)
				end
			end
		end
		search.FocusLost:Connect(paintList)
		local filterIndex, filterButton = 1, nil
		filterButton = Ui.button(spawner, { text = "Brainrots", style = "sky", size = UDim2.fromOffset(160, 46), position = UDim2.fromOffset(252, 0), textSize = 18, onClick = function()
			filterIndex = filterIndex % #filters + 1
			filter = filters[filterIndex].id
			search.Text = ""
			filterButton.setText(filters[filterIndex].name)
			paintList()
		end })
		local wild = Ui.title(spawner, "", 20, { Size = UDim2.fromOffset(414, 40), Position = UDim2.fromOffset(2, 62), TextColor3 = Theme.white })

		-- ===== Admin Abuse =====
		local abuse = page("abuse", true)
		local duration, everyServer = 5, false
		local grid = Ui.frame(abuse, { Size = UDim2.fromOffset(620, 316) })
		Ui.grid(grid, 198, 96, 12)
		local function tile(event, order)
			local cell = Ui.frame(grid, { Name = event.id, LayoutOrder = order, BackgroundColor3 = event.color, Corner = 18, Stroke = { Theme.line, 4 } })
			Ui.icon(cell, event.icon, { Size = UDim2.fromOffset(64, 64), Position = UDim2.fromOffset(4, 14), Rotation = -8, shade = event.color:Lerp(Theme.ink, 0.5) })
			Ui.title(cell, event.name, 19, { Size = UDim2.fromOffset(122, 78), Position = UDim2.fromOffset(72, 9), TextColor3 = Theme.white, TextWrapped = true })
			Ui.hit(cell, function()
				send("event", { id = event.id, minutes = duration, all = everyServer })
			end)
		end
		for i, event in ipairs(AdminEvents.List) do
			tile(event, i)
		end
		local right = Ui.frame(abuse, { Size = UDim2.fromOffset(300, 316), Position = UDim2.fromOffset(648, 0) })
		Ui.grid(right, 300, 96, 12)
		local keep = grid
		grid = right
		for i, event in ipairs(AdminEvents.Instant) do
			tile(event, i)
		end
		grid = keep
		local times = Ui.frame(abuse, { Name = "Times", Size = UDim2.fromOffset(620, 50), Position = UDim2.fromOffset(0, 332) })
		Ui.list(times, 9, true)
		local timeButtons = {}
		for i, value in ipairs({ 1, 5, 15, 30 }) do
			timeButtons[value] = Ui.button(times, { text = value .. " min", style = "light", size = UDim2.fromOffset(92, 48), textSize = 19, order = i, onClick = function()
				duration = value
				paint()
			end })
		end
		local serverButton = Ui.button(times, { text = "", style = "light", size = UDim2.fromOffset(206, 48), textSize = 18, order = 9, onClick = function()
			everyServer = not everyServer
			paint()
		end })
		Ui.button(abuse, { text = "Tout arrêter", style = "red", size = UDim2.fromOffset(300, 50), position = UDim2.fromOffset(648, 332), textSize = 22, onClick = function()
			send("stop", { all = everyServer })
		end })
		local speech = field(abuse, "SayBox", "Ton annonce à tout le monde…", 0, 400, 632)
		Ui.button(abuse, { text = "Annoncer", style = "gold", size = UDim2.fromOffset(300, 50), position = UDim2.fromOffset(648, 398), textSize = 22, onClick = function()
			if send("say", { text = speech.Text, all = everyServer }) then
				speech.Text = ""
			end
		end })

		-- ===== Codes : le million de codes, 8 par page =====
		local codes = page("codes", true)
		local rarityId, sheetNumber, sheets = "Common", 1, 1
		local rarityBar = Ui.frame(codes, { Size = UDim2.fromOffset(952, 46) })
		Ui.list(rarityBar, 8, true)
		local rarityButtons, codeRows = {}, {}
		local codeInfo = Ui.title(codes, "", 18, { Size = UDim2.fromOffset(948, 26), Position = UDim2.fromOffset(2, 54), TextColor3 = Theme.white })
		local codeGrid = Ui.frame(codes, { Name = "List", Size = UDim2.fromOffset(948, 290), Position = UDim2.fromOffset(2, 90) })
		Ui.grid(codeGrid, 466, 62, 12)
		for i = 1, 8 do
			local cell = Ui.frame(codeGrid, { Name = "Code" .. i, LayoutOrder = i, BackgroundColor3 = Theme.white, Corner = 14, Stroke = { Theme.line, 3 } })
			local label = Ui.text(cell, "", 15, { Size = UDim2.fromOffset(104, 62), Position = UDim2.fromOffset(12, 0), TextColor3 = Theme.inkSoft })
			-- Champ de texte : on peut sélectionner le code et le copier.
			local text = Ui.new("TextBox", { Parent = cell, Name = "Code", Size = UDim2.fromOffset(336, 46), Position = UDim2.fromOffset(120, 8), BackgroundColor3 = Theme.paper, Text = "", TextEditable = false, ClearTextOnFocus = false, FontFace = Theme.title, TextSize = 23, TextColor3 = Theme.ink, Corner = 10 })
			codeRows[i] = { cell = cell, label = label, text = text }
		end
		local function loadCodes()
			local ok, result = Net.quiet("Admin", "codes", { rarity = rarityId, page = sheetNumber })
			if ok then
				sheets = result.pages
				for i, row in ipairs(codeRows) do
					local entry = result.codes[i]
					row.cell.Visible = entry ~= nil
					if entry then
						row.label.Text = "n° " .. entry.number
						row.text.Text = entry.code
					end
				end
			end
			local entry = PromoCodes.ById[rarityId]
			codeInfo.Text = entry.count .. " codes : " .. RewardText.list(entry.reward, State.stats.income) .. (if entry.uses then "  (" .. entry.uses .. " joueur(s) par code)" else "")
			for id, button in pairs(rarityButtons) do
				button.setStyle(if id == rarityId then "mint" else "light")
			end
		end
		for i, rarity in ipairs(Rarities.List) do
			rarityButtons[rarity.id] = Ui.button(rarityBar, { text = rarity.name, style = "light", size = UDim2.fromOffset(111, 46), textSize = 16, order = i, onClick = function()
				rarityId, sheetNumber = rarity.id, 1
				loadCodes()
			end })
		end
		local nav = Ui.frame(codes, { Size = UDim2.fromOffset(948, 54), Position = UDim2.fromOffset(2, 396) })
		Ui.list(nav, 12, true, { HorizontalAlignment = Enum.HorizontalAlignment.Center })
		local function turn(text, order, style, width, step)
			Ui.button(nav, { text = text, style = style, size = UDim2.fromOffset(width, 52), textSize = 20, order = order, onClick = function()
				sheetNumber = step()
				loadCodes()
			end })
		end
		turn("Avant", 1, "light", 150, function()
			return if sheetNumber > 1 then sheetNumber - 1 else sheets
		end)
		turn("Au hasard", 2, "gold", 240, function()
			return math.random(1, sheets)
		end)
		turn("Après", 3, "light", 150, function()
			return if sheetNumber < sheets then sheetNumber + 1 else 1
		end)

		-- ===== Journal =====
		local journal = page("journal", true)
		local lines = Ui.scroll(journal, { Name = "Lines", Size = UDim2.fromOffset(948, 388) })
		Ui.list(lines, 6)
		local pardon = field(journal, "PardonBox", "UserId à débannir", 2, 404, 300)
		Ui.button(journal, { text = "Débannir", style = "mint", size = UDim2.fromOffset(200, 46), position = UDim2.fromOffset(316, 403), textSize = 20, onClick = function()
			send("unban", { id = number(pardon.Text) })
		end })

		-- ===== Affichage =====
		function paint()
			for id, frame in pairs(pages) do
				frame.Visible = id == current
			end
			side.Visible = current == "players" or current == "spawn"
			local found
			for i = 0, 6 do
				local player = info.players[i]
				local button = targetButtons[i]
				button.root.Visible = i == 0 or player ~= nil
				button.setText(if i == 0 then "Tout le monde" elseif player then player.name else "")
				button.setStyle(if target == (if i == 0 then 0 else player and player.id) then "red" else "light")
				found = found or (player and player.id == target and player)
			end
			if target ~= 0 and not found then
				target = 0
				paint()
				return
			end
			who.Text = if found then found.name else "Tout le monde"
			resume.Text = if found then NumberFormat.money(found.money) .. "   +" .. NumberFormat.money(found.income) .. "/s   " .. NumberFormat.short(found.power) .. " force   Rebirth " .. found.rebirths .. "   " .. found.creatures .. " créatures" .. (if found.frozen then "   GELÉ" else "")
				else #info.players .. " joueur(s) ici"
			wild.Text = (info.wild or 0) .. "/30 brainrots sur la place"
			give.setText("Donner à " .. nameOf(target))
			for value, button in pairs(timeButtons) do
				button.setStyle(if value == duration then "gold" else "light")
			end
			serverButton.setText(if everyServer then "Tous les serveurs" else "Ce serveur")
			serverButton.setStyle(if everyServer then "violet" else "light")
			Ui.clear(lines)
			for i, entry in ipairs(info.journal) do
				local cell = Ui.frame(lines, { Size = UDim2.new(1, -14, 0, 34), LayoutOrder = i, BackgroundColor3 = if i % 2 == 0 then Theme.white else Theme.paper, Corner = 8 })
				Ui.text(cell, os.date("!%H:%M", entry.time) .. "   " .. entry.who .. " " .. entry.text, 17, { Size = UDim2.new(1, -20, 1, 0), Position = UDim2.fromOffset(10, 0) })
			end
		end
		function load()
			local ok, result = Net.quiet("Admin", "info", {})
			if ok then
				info = result
				paint()
			end
		end
		local select = Ui.tabs(body, { { id = "players", name = "Joueurs" }, { id = "spawn", name = "Brainrots" }, { id = "abuse", name = "Admin Abuse", width = 200 }, { id = "codes", name = "Codes" }, { id = "journal", name = "Journal" } }, { size = UDim2.fromOffset(940, 48), position = UDim2.fromOffset(4, 0), width = 158, textSize = 21, style = "red", onSelect = function(id)
			current = id
			paint()
			if id == "codes" then
				loadCodes()
			end
		end })
		select(current, true)
		paintList()
		paintChosen()
		return {
			open = function()
				paint()
				load()
			end,
			refresh = function() end,
		}
	end,
}
