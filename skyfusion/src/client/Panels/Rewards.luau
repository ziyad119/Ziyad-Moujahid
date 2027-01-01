-- Cadeaux : connexion et temps de jeu.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Quests = require(Shared.Config.Quests)
local RewardText = require(Shared.Util.RewardText)
local NumberFormat = require(Shared.Util.NumberFormat)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Theme = Ui.Theme

local function rewardIcon(rewards)
	local kind = rewards[1].type
	return if kind == "block" then "block" elseif kind == "boost" then "bolt" elseif kind == "creature" then "paw" else "coin"
end

local function buildLogin(page)
	local grid = Ui.frame(page, { Size = UDim2.fromOffset(960, 300), Position = UDim2.fromOffset(4, 16) })
	Ui.grid(grid, 126, 270, 11)
	local days = {}
	for day, rewards in ipairs(Quests.Login) do
		local card = Ui.frame(grid, { LayoutOrder = day, BackgroundColor3 = Theme.white, Corner = 20 })
		local stroke = Ui.new("UIStroke", { Parent = card, Color = Theme.line, Thickness = 3 })
		Ui.title(card, "Jour " .. day, 20, { Size = UDim2.new(1, 0, 0, 28), Position = UDim2.fromOffset(0, 12), TextXAlignment = Enum.TextXAlignment.Center })
		Ui.tile(card, rewardIcon(rewards), if day == 7 then Theme.gold else Theme.sky, { Size = UDim2.fromOffset(80, 80), Position = UDim2.new(0.5, 0, 0, 52), AnchorPoint = Vector2.new(0.5, 0) })
		local text = Ui.text(card, "", 15, { Size = UDim2.new(1, -12, 0, 58), Position = UDim2.fromOffset(6, 142), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center })
		local done = Ui.chip(card, "Reçu", Theme.mint, { Size = UDim2.fromOffset(80, 26), Position = UDim2.new(0.5, 0, 1, -36), AnchorPoint = Vector2.new(0.5, 0), TextSize = 15 })
		days[day] = { card = card, stroke = stroke, text = text, done = done, rewards = rewards }
	end
	local claim = Ui.button(page, { text = "", icon = "gift", style = "gold", size = UDim2.fromOffset(420, 68), position = UDim2.new(0.5, 0, 0, 340), anchor = Vector2.new(0.5, 0), textSize = 28, iconSize = 32, onClick = function()
		Net.call("ClaimLogin")
	end })
	return function()
		local login = State.quests.login
		local today = (login.streak - 1) % #Quests.Login + 1
		for day, entry in ipairs(days) do
			local received = day < today or (day == today and login.claimed)
			entry.done.Visible = received
			entry.text.Text = RewardText.list(entry.rewards, State.stats.income)
			entry.stroke.Thickness = if day == today then 6 else 3
			entry.card.BackgroundColor3 = if day == today then Theme.gold elseif day == 7 then Color3.fromHex("FF9BD0") else Theme.white
		end
		claim.setText(if login.claimed then "Reviens demain" else "Récupérer le jour " .. today)
		claim.setEnabled(not login.claimed)
	end
end

local function buildPlaytime(page)
	local title = Ui.title(page, "", 26, { Size = UDim2.fromOffset(900, 32), TextColor3 = Theme.white })
	local grid = Ui.frame(page, { Size = UDim2.fromOffset(960, 420), Position = UDim2.fromOffset(4, 46) })
	Ui.grid(grid, 308, 194, 14)
	local cards = {}
	for i, entry in ipairs(Quests.Playtime) do
		local card = Ui.frame(grid, { LayoutOrder = i, BackgroundColor3 = Theme.white, Corner = 22, Stroke = { Theme.line, 2 } })
		Ui.tile(card, rewardIcon(entry.reward), Theme.sky, { Size = UDim2.fromOffset(72, 72), Position = UDim2.fromOffset(16, 16) })
		Ui.title(card, math.floor(entry.seconds / 60) .. " minutes", 21, { Size = UDim2.fromOffset(200, 28), Position = UDim2.fromOffset(102, 16) })
		local text = Ui.text(card, "", 16, { Size = UDim2.fromOffset(200, 44), Position = UDim2.fromOffset(102, 46), TextWrapped = true, TextColor3 = Theme.inkSoft, TextYAlignment = Enum.TextYAlignment.Top })
		local set = Ui.bar(card, { Size = UDim2.fromOffset(280, 20), Position = UDim2.fromOffset(16, 102) }, Theme.sky)
		local button = Ui.button(card, { text = "", style = "gold", size = UDim2.fromOffset(280, 50), position = UDim2.fromOffset(16, 134), textSize = 19, onClick = function()
			Net.call("ClaimPlaytime", i)
		end })
		cards[i] = { text = text, set = set, button = button }
	end
	return function()
		local playtime = State.quests.playtime
		local seconds = playtime.seconds + math.max(0, State.now() - playtime.at)
		title.Text = "Aujourd'hui : " .. NumberFormat.time(seconds)
		for i, entry in ipairs(Quests.Playtime) do
			local card = cards[i]
			local claimed = playtime.claimed[tostring(i)]
			card.text.Text = RewardText.list(entry.reward, State.stats.income)
			card.set(seconds / entry.seconds, if seconds >= entry.seconds then "Prêt" else NumberFormat.time(entry.seconds - seconds))
			card.button.setText(if claimed then "Récupéré" elseif seconds >= entry.seconds then "Récupérer" else "Patience…")
			card.button.setEnabled(not claimed and seconds >= entry.seconds)
		end
	end
end

return {
	id = "Rewards",
	title = "Cadeaux",
	icon = "gift",
	color = Theme.pink,
	build = function(body)
		local builders = { login = buildLogin, playtime = buildPlaytime }
		local pages, painters = {}, {}
		local current = "login"
		for id in pairs(builders) do
			pages[id] = Ui.frame(body, { Name = id, Size = UDim2.fromOffset(960, 458), Position = UDim2.fromOffset(0, 58), Visible = false })
		end
		local function show(id)
			current = id
			for name, page in pairs(pages) do
				page.Visible = name == id
			end
			painters[id] = painters[id] or builders[id](pages[id])
			painters[id]()
		end
		local select = Ui.tabs(body, { { id = "login", name = "Connexion" }, { id = "playtime", name = "Temps de jeu" } }, { size = UDim2.fromOffset(700, 48), width = 168, style = "pink", onSelect = show })
		select(current, true)
		return {
			open = function(options)
				select(options.Tab or current)
			end,
			refresh = function(changed)
				if painters[current] and changed and (changed.quests or changed.stats) then
					painters[current]()
				end
			end,
		}
	end,
}
