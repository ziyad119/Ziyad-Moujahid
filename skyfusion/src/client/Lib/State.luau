-- Copie locale de l'état envoyé par le serveur. Le client ne fait que l'afficher.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Rebirths = require(Shared.Config.Rebirths)

local State = {
	ready = false,
	stats = { money = 0, income = 0, incomeMult = 1, power = 0, powerMult = 1, luck = 1, rebirths = 0, reserve = 0, fusionReadyAt = 0, boosts = {}, lifetime = {} },
	creatures = {},
	slots = {},
	blocks = {},
	shop = { upgrades = {}, items = {}, equipment = {} },
	decor = { current = { theme = "sky" }, themes = {}, owned = {} },
	quests = { daily = {}, weekly = {}, achievements = {}, login = { streak = 1, claimed = true }, playtime = { seconds = 0, at = 0, claimed = {} } },
	index = { found = {}, claimed = {} },
	recipes = {},
	settings = { music = true, sounds = true, effects = true, lowGraphics = false, hideOthers = false },
	base = {},
	admin = false,
	live = { events = {}, boss = {} },
	boards = { income = {}, power = {}, fortune = {}, rebirths = {} },
}

local listeners = {}

function State.onChange(fn)
	table.insert(listeners, fn)
end

local function emit(changed)
	for _, fn in ipairs(listeners) do
		task.spawn(fn, changed)
	end
end

function State.apply(patch)
	local changed = {}
	for section, value in pairs(patch) do
		changed[section] = true
		if section == "creatures" then
			if value.full then
				State.creatures = value.set
			else
				for uid, item in pairs(value.set) do
					State.creatures[uid] = item
				end
				for _, uid in ipairs(value.removed) do
					State.creatures[uid] = nil
				end
			end
		else
			State[section] = value
		end
	end
	State.ready = true
	emit(changed)
end

function State.setBoards(boards)
	State.boards = boards
	emit({ boards = true })
end

-- Points de vie du boss, envoyés plusieurs fois par seconde pendant le combat.
function State.setBoss(data)
	if State.live.boss.hp then
		State.live.boss.hp = data.hp
		emit({ boss = true })
	end
end

function State.unlockedSlots()
	return Rebirths.slots(State.stats.rebirths)
end

function State.creatureCount()
	local total = 0
	for _ in pairs(State.creatures) do
		total += 1
	end
	return total
end

function State.slotOf(uid)
	for slot, placed in pairs(State.slots) do
		if placed == uid then
			return tonumber(slot)
		end
	end
	return nil
end

-- Heure du serveur, commune à tous les appareils.
function State.now()
	return workspace:GetServerTimeNow()
end

return State
