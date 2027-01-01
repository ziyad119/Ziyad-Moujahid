-- Missions quotidiennes, hebdomadaires et succès.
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

local icons = { blocksOpened = "block", fusions = "fusion", levelUps = "star", crystals = "gem", machineSeconds = "power", upgrades = "bolt", earned = "coin", playSeconds = "clock", rebirths = "rebirth", chests = "chest" }

return {
	id = "Missions",
	title = "Missions",
	icon = "list",
	color = Theme.violet,
	build = function(body)
		local current = "daily"
		local timer = Ui.text(body, "", 16, { Size = UDim2.fromOffset(330, 48), Position = UDim2.new(1, 0, 0, 0), AnchorPoint = Vector2.new(1, 0), TextXAlignment = Enum.TextXAlignment.Right, TextColor3 = Theme.inkSoft })
		local scroll = Ui.scroll(body, { Size = UDim2.fromOffset(960, 456), Position = UDim2.fromOffset(0, 60) })
		Ui.new("UIPadding", { Parent = scroll, PaddingTop = UDim.new(0, 3), PaddingLeft = UDim.new(0, 3), PaddingBottom = UDim.new(0, 8) })
		Ui.list(scroll, 10)
		local rows = {}

		local function row(order, key, icon, name, reward, onClaim)
			local card = Ui.frame(scroll, { Name = key, Size = UDim2.new(1, -14, 0, 92), LayoutOrder = order, BackgroundColor3 = Theme.white, Corner = 20, Stroke = { Theme.line, 2 } })
			Ui.tile(card, icon, Theme.violet, { Size = UDim2.fromOffset(64, 64), Position = UDim2.fromOffset(14, 14) })
			Ui.title(card, name, 20, { Size = UDim2.fromOffset(600, 26), Position = UDim2.fromOffset(94, 10) })
			local rewardLabel = Ui.text(card, reward, 15, { Size = UDim2.fromOffset(620, 20), Position = UDim2.fromOffset(94, 36), TextColor3 = Theme.inkSoft })
			local set = Ui.bar(card, { Size = UDim2.fromOffset(620, 20), Position = UDim2.fromOffset(94, 62), TextSize = 14 }, Theme.violet)
			local button = Ui.button(card, { text = "", style = "gold", size = UDim2.fromOffset(190, 56), position = UDim2.new(1, -14, 0.5, 0), anchor = Vector2.new(1, 0.5), textSize = 19, onClick = onClaim })
			rows[key] = { set = set, button = button, reward = rewardLabel }
		end

		local function paint()
			if current == "achievements" then
				for _, achievement in ipairs(Quests.Achievements) do
					local entry = rows[achievement.id]
					local tier = (State.quests.achievements[achievement.id] or 0) + 1
					local goal = achievement.goals[tier]
					local value = State.stats.lifetime[achievement.stat] or 0
					if goal then
						entry.set(value / goal, achievement.text .. " : " .. NumberFormat.short(value) .. " / " .. NumberFormat.short(goal))
						entry.reward.Text = "Palier " .. tier .. " sur " .. #achievement.goals .. "  ·  " .. RewardText.list(Quests.AchievementRewards[tier], State.stats.income)
						entry.button.setText(if value >= goal then "Récupérer" else "En cours")
						entry.button.setEnabled(value >= goal)
					else
						entry.set(1, "Tous les paliers terminés")
						entry.reward.Text = "Succès complet"
						entry.button.setText("Terminé")
						entry.button.setEnabled(false)
					end
				end
				timer.Text = ""
				return
			end
			for _, quest in ipairs(if current == "daily" then Quests.Daily else Quests.Weekly) do
				local state, entry = State.quests[current][quest.id], rows[quest.id]
				if state and entry then
					entry.set(state.progress / quest.goal, NumberFormat.short(state.progress) .. " / " .. NumberFormat.short(quest.goal))
					entry.button.setText(if state.claimed then "Récupérée" elseif state.progress >= quest.goal then "Récupérer" else "En cours")
					entry.button.setEnabled(not state.claimed and state.progress >= quest.goal)
				end
			end
			local now = State.now()
			local day = 86400
			local left = if current == "daily" then day - now % day else 7 * day - (now + 3 * day) % (7 * day)
			timer.Text = "Nouvelles missions dans " .. (if left > 2 * day then math.floor(left / day) .. " jours" else NumberFormat.time(left))
		end

		local signature
		local function build()
			Ui.clear(scroll)
			rows = {}
			if current == "achievements" then
				for i, achievement in ipairs(Quests.Achievements) do
					row(i, achievement.id, icons[achievement.stat] or "star", achievement.name, "", function()
						Net.call("ClaimAchievement", achievement.id)
					end)
				end
			else
				for i, quest in ipairs(if current == "daily" then Quests.Daily else Quests.Weekly) do
					if State.quests[current][quest.id] then
						row(i, quest.id, icons[quest.stat] or "star", quest.text, "Récompense : " .. RewardText.list(quest.reward, State.stats.income), function()
							Net.call("ClaimQuest", quest.id)
						end)
					end
				end
			end
			paint()
		end
		-- Reconstruit la liste si les missions du jour ont changé.
		local function refresh()
			local ids = { current }
			for id in pairs(State.quests.daily) do
				table.insert(ids, id)
			end
			for id in pairs(State.quests.weekly) do
				table.insert(ids, id)
			end
			table.sort(ids)
			local new = table.concat(ids, ",")
			if new ~= signature then
				signature = new
				build()
			else
				paint()
			end
		end
		local select = Ui.tabs(body, { { id = "daily", name = "Du jour" }, { id = "weekly", name = "De la semaine" }, { id = "achievements", name = "Succès" } }, { size = UDim2.fromOffset(600, 48), width = 168, style = "violet", onSelect = function(id)
			current = id
			scroll.CanvasPosition = Vector2.zero
			refresh()
		end })
		select(current, true)
		return {
			refresh = function(changed)
				if changed == nil or changed.quests or changed.stats then
					refresh()
				end
			end,
		}
	end,
}
