-- Classements mondiaux : lignes communes à l'interface et aux panneaux de la carte.
local Players = game:GetService("Players")
local CollectionService = game:GetService("CollectionService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local NumberFormat = require(Shared.Util.NumberFormat)
local Ui = require(script.Parent.Ui)
local State = require(script.Parent.State)
local Theme = Ui.Theme

local Boards = {}

Boards.List = {
	{ id = "income", name = "Revenus", title = "TOP 100 REVENUS", unit = "/s", color = Theme.mint, icon = "coin" },
	{ id = "power", name = "Force", title = "TOP 100 FORCE", unit = "", color = Theme.sky, icon = "power" },
	{ id = "fortune", name = "Fortune", title = "TOP 100 FORTUNE", unit = "", color = Theme.gold, icon = "chest" },
	{ id = "rebirths", name = "Rebirths", title = "TOP 100 REBIRTHS", unit = "", color = Theme.violet, icon = "rebirth" },
}
Boards.ById = {}
for _, board in ipairs(Boards.List) do
	Boards.ById[board.id] = board
end

local medals = { Theme.gold, Color3.fromHex("C8D4E6"), Color3.fromHex("E39A5C") }

function Boards.format(boardId, value)
	if boardId == "rebirths" then
		return tostring(math.floor(value + 0.5))
	elseif boardId == "power" then
		return NumberFormat.short(value)
	end
	return NumberFormat.money(value) .. Boards.ById[boardId].unit
end

-- Remplit une liste défilante. Les lignes existantes sont réutilisées.
function Boards.fill(scroll, boardId, height, dark)
	local entries = State.boards[boardId] or {}
	local me = Players.LocalPlayer.UserId
	for rank, entry in ipairs(entries) do
		local row = scroll:FindFirstChild("Row" .. rank)
		if not row then
			row = Ui.frame(scroll, { Name = "Row" .. rank, Size = UDim2.new(1, -10, 0, height), LayoutOrder = rank, Corner = height * 0.28 })
			Ui.chip(row, tostring(rank), medals[rank] or (if dark then Color3.fromHex("5E3520") else Theme.line), { Name = "Rank", Size = UDim2.fromOffset(height * 0.95, height * 0.62), Position = UDim2.new(0, height * 0.16, 0.5, 0), AnchorPoint = Vector2.new(0, 0.5), TextSize = height * 0.4, TextColor3 = if rank <= 3 or not dark then Theme.ink else Theme.white })
			Ui.new("ImageLabel", { Parent = row, Name = "Avatar", Size = UDim2.fromOffset(height * 0.8, height * 0.8), Position = UDim2.new(0, height * 1.25, 0.5, 0), AnchorPoint = Vector2.new(0, 0.5), BackgroundColor3 = Theme.cloud, Corner = UDim.new(1, 0) })
			Ui.title(row, "", height * 0.42, { Name = "PlayerName", Size = UDim2.new(1, -height * 5.4, 1, 0), Position = UDim2.fromOffset(height * 2.25, 0), TextColor3 = if dark then Theme.white else Theme.ink })
			Ui.title(row, "", height * 0.44, { Name = "Value", Size = UDim2.new(0, height * 3, 1, 0), Position = UDim2.new(1, -height * 0.25, 0, 0), AnchorPoint = Vector2.new(1, 0), TextXAlignment = Enum.TextXAlignment.Right, TextColor3 = if dark then Boards.ById[boardId].color:Lerp(Theme.white, 0.35) else Theme.ink })
		end
		row.BackgroundTransparency = 0
		row.BackgroundColor3 = if entry.userId == me then (if dark then Color3.fromHex("8A5433") else Color3.fromHex("FFF0B8")) elseif dark then Color3.fromHex("46291A") else Theme.white
		row.PlayerName.Text = entry.name or "Joueur"
		row.Value.Text = Boards.format(boardId, entry.value)
		if entry.userId and entry.userId > 0 then
			row.Avatar.Image = "rbxthumb://type=AvatarHeadShot&id=" .. entry.userId .. "&w=48&h=48"
		end
	end
	for _, child in ipairs(scroll:GetChildren()) do
		local rank = tonumber(string.match(child.Name, "^Row(%d+)$"))
		if rank and rank > #entries then
			child:Destroy()
		end
	end
	return #entries
end

-- Petits panneaux à côté des bases.
function Boards.startWorld()
	local gui = Players.LocalPlayer:WaitForChild("PlayerGui")
	local screens = {}
	local function add(part)
		local board = Boards.ById[part:GetAttribute("Board")]
		local surface = Ui.new("SurfaceGui", { Parent = gui, Name = "Classement_" .. board.id, Adornee = part, Face = Enum.NormalId.Front, SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud, PixelsPerStud = 50, LightInfluence = 0, MaxDistance = 180, ResetOnSpawn = false })
		Ui.title(surface, board.title, 56, { Size = UDim2.new(1, 0, 0, 84), TextColor3 = board.color, TextXAlignment = Enum.TextXAlignment.Center })
		local scroll = Ui.scroll(surface, { Size = UDim2.new(1, -40, 1, -104), Position = UDim2.fromOffset(20, 92) })
		Ui.list(scroll, 8)
		local empty = Ui.title(surface, "Calcul du classement…", 44, { Size = UDim2.new(1, 0, 0, 80), Position = UDim2.fromOffset(0, 240), TextColor3 = Theme.cloud, TextXAlignment = Enum.TextXAlignment.Center })
		screens[board.id] = { scroll = scroll, empty = empty }
	end
	for _, part in ipairs(CollectionService:GetTagged("LeaderboardScreen")) do
		add(part)
	end
	local function refresh()
		for id, screen in pairs(screens) do
			screen.empty.Visible = Boards.fill(screen.scroll, id, 64, true) == 0
		end
	end
	CollectionService:GetInstanceAddedSignal("LeaderboardScreen"):Connect(function(part)
		if not screens[part:GetAttribute("Board")] then
			add(part)
			refresh()
		end
	end)
	State.onChange(function(changed)
		if changed.boards then
			refresh()
		end
	end)
	refresh()
end

return Boards
