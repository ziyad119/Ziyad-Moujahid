--[[
	Icônes originales dessinées avec des formes simples (aucune image à importer).
	Chaque forme : { centre x, centre y, largeur, hauteur, rotation, arrondi 0-1, teinte }, dans une grille de 24.
	Teintes : w = couleur principale, d = ombre, a = accent doré.
]]
local Icons = {}

local R = 1 -- cercle
local function ringTeeth(count, radius, w, h)
	local list = {}
	for i = 1, count do
		local angle = i / count * math.pi * 2
		table.insert(list, { 12 + math.sin(angle) * radius, 12 - math.cos(angle) * radius, w, h, math.deg(angle), 0.25, "w" })
	end
	return list
end
local function merge(...)
	local list = {}
	for _, group in ipairs({ ... }) do
		for _, shape in ipairs(group) do
			table.insert(list, shape)
		end
	end
	return list
end

local shapes = {
	shop = { { 12, 8, 10, 10, 0, R, "w" }, { 12, 8, 6, 6, 0, R, "d" }, { 12, 14.5, 18, 13, 0, 0.3, "w" }, { 12, 14, 5, 5, 45, 0.15, "a" } },
	paw = { { 12, 15.5, 11, 9, 0, 0.9, "w" }, { 5, 10.5, 4.4, 5.6, -24, R, "w" }, { 9.5, 6.4, 4.4, 6, -8, R, "w" }, { 14.5, 6.4, 4.4, 6, 8, R, "w" }, { 19, 10.5, 4.4, 5.6, 24, R, "w" }, { 12, 16, 4.6, 3.6, 0, 0.9, "a" } },
	fusion = { { 7.6, 9, 9.4, 9.4, 0, R, "w" }, { 16.4, 9, 9.4, 9.4, 0, R, "w" }, { 12, 16, 9.4, 9.4, 0, R, "w" }, { 12, 11.6, 5, 5, 45, 0.2, "a" } },
	rebirth = { { 12, 15.6, 3.6, 9, 0, 0.3, "w" }, { 9, 9.4, 10, 3.8, -45, 0.4, "w" }, { 15, 9.4, 10, 3.8, 45, 0.4, "w" }, { 9.6, 4.9, 7, 2.6, -45, 0.4, "a" }, { 14.4, 4.9, 7, 2.6, 45, 0.4, "a" }, { 12, 21.4, 10, 2.4, 0, 0.5, "w" } },
	brush = { { 15.6, 8.4, 5, 15, 45, 0.5, "w" }, { 8.6, 15.4, 7, 5, 45, 0.15, "d" }, { 6, 18, 7.6, 7.6, 45, 0.45, "a" } },
	podium = { { 12, 14, 6.2, 16, 0, 0.18, "w" }, { 5, 17.4, 6, 9.4, 0, 0.18, "w" }, { 19, 18.6, 6, 7, 0, 0.18, "w" }, { 12, 4, 4.2, 4.2, 45, 0.2, "a" } },
	ticket = { { 12, 12, 20, 12.6, -12, 0.25, "w" }, { 2.6, 14, 4.6, 4.6, 0, R, "d" }, { 21.4, 10, 4.6, 4.6, 0, R, "d" }, { 12, 12, 5.4, 5.4, 33, 0.2, "a" } },
	list = { { 12, 12.4, 16, 19, 0, 0.22, "w" }, { 12, 3.6, 8, 4, 0, 0.45, "a" }, { 8, 10, 3, 3, 0, 0.3, "d" }, { 14, 10, 6.4, 2, 0, 0.5, "d" }, { 8, 15.4, 3, 3, 0, 0.3, "d" }, { 14, 15.4, 6.4, 2, 0, 0.5, "d" } },
	gift = { { 12, 15.4, 17, 11.4, 0, 0.18, "w" }, { 12, 8.6, 20, 4.8, 0, 0.3, "w" }, { 12, 14, 4, 15, 0, 0.1, "a" }, { 8.6, 4.6, 7, 4, 28, R, "a" }, { 15.4, 4.6, 7, 4, -28, R, "a" } },
	gear = merge(ringTeeth(8, 8.4, 4.4, 5), { { 12, 12, 15, 15, 0, R, "w" }, { 12, 12, 6, 6, 0, R, "d" } }),
	home = { { 12, 8.4, 12.4, 12.4, 45, 0.12, "w" }, { 12, 15.4, 13.6, 10.4, 0, 0.12, "w" }, { 12, 17.2, 4.6, 7, 0, 0.25, "a" } },
	island = { { 12, 15.6, 10.4, 10.4, 45, 0.2, "d" }, { 12, 13.6, 21, 5.6, 0, R, "w" }, { 10, 8.6, 2.6, 8, 0, 0.3, "d" }, { 10, 5, 10, 8, 0, R, "a" }, { 17, 10.4, 5, 4, 0, R, "w" } },
	bolt = { { 13.2, 7, 6, 11.5, 26, 0.1, "a" }, { 10.8, 17, 6, 11.5, 26, 0.1, "a" }, { 12, 12, 13.6, 5.2, -14, 0.1, "a" } },
	power = { { 12, 12, 13, 3.6, 0, 0.3, "w" }, { 5, 12, 4, 13, 0, 0.35, "w" }, { 19, 12, 4, 13, 0, 0.35, "w" }, { 1.9, 12, 2.8, 7, 0, 0.5, "a" }, { 22.1, 12, 2.8, 7, 0, 0.5, "a" } },
	coin = { { 12, 12, 20, 20, 0, R, "a" }, { 12, 12, 14.6, 14.6, 0, R, "d" }, { 12, 12, 12.4, 12.4, 0, R, "a" }, { 12, 12, 5.6, 5.6, 45, 0.2, "w" } },
	clover = { { 8.4, 8.4, 8.4, 8.4, 0, R, "w" }, { 15.6, 8.4, 8.4, 8.4, 0, R, "w" }, { 8.4, 15.6, 8.4, 8.4, 0, R, "w" }, { 15.6, 15.6, 8.4, 8.4, 0, R, "w" }, { 12, 12, 4, 4, 45, 0.3, "a" } },
	flame = { { 12, 14.4, 14, 14, 0, R, "w" }, { 12, 9.2, 9.9, 9.9, 45, 0.2, "w" }, { 12, 16.6, 7, 7, 0, R, "a" }, { 12, 13.8, 5, 5, 45, 0.25, "a" } },
	gem = { { 12, 12, 13.6, 13.6, 45, 0.12, "w" }, { 12, 12, 7, 7, 45, 0.12, "a" } },
	star = { { 12, 12, 13, 13, 0, 0.14, "w" }, { 12, 12, 13, 13, 45, 0.14, "w" }, { 12, 12, 7, 7, 0, R, "a" } },
	glove = { { 12.6, 9.6, 13, 11, 0, 0.45, "w" }, { 5.4, 12, 5, 8, -32, 0.5, "w" }, { 12.6, 17.8, 10.4, 5.4, 0, 0.25, "a" } },
	wings = { { 6.4, 9.6, 12, 4.6, 32, 0.6, "w" }, { 17.6, 9.6, 12, 4.6, -32, 0.6, "w" }, { 7.4, 14.4, 9, 4, 20, 0.6, "w" }, { 16.6, 14.4, 9, 4, -20, 0.6, "w" }, { 12, 14, 4, 9, 0, 0.5, "a" } },
	halo = { { 12, 7, 18, 7.6, 0, R, "a" }, { 12, 7, 12, 3.8, 0, R, "d" }, { 12, 17, 11, 11, 0, R, "w" } },
	crown = { { 12, 16.6, 18, 7, 0, 0.18, "w" }, { 5.4, 10.6, 6, 6, 45, 0.15, "w" }, { 12, 8.6, 7.6, 7.6, 45, 0.15, "w" }, { 18.6, 10.6, 6, 6, 45, 0.15, "w" }, { 12, 16.6, 3.6, 3.6, 45, 0.2, "a" } },
	magnet = { { 12, 14, 18, 16, 0, 0.9, "w" }, { 12, 10, 18, 9, 0, 0.1, "w" }, { 12, 10, 7.4, 15, 0, 0.5, "d" }, { 5.6, 5, 5.2, 4, 0, 0.1, "a" }, { 18.4, 5, 5.2, 4, 0, 0.1, "a" } },
	chest = { { 12, 8.4, 20, 8.6, 0, 0.55, "w" }, { 12, 15.6, 20, 9.4, 0, 0.14, "w" }, { 12, 11.6, 20, 1.8, 0, 0, "d" }, { 12, 12.4, 4.6, 5.4, 0, 0.3, "a" } },
	moon = { { 11, 12, 18, 18, 0, R, "a" }, { 15.4, 9, 13, 13, 0, R, "d" }, { 18, 6, 3, 3, 45, 0.2, "w" } },
	boot = { { 9, 8.6, 8, 14, 0, 0.25, "w" }, { 12.6, 16, 15.4, 6.6, 0, 0.5, "w" }, { 12.6, 20.4, 16.4, 2.6, 0, 0.4, "a" } },
	lock = { { 12, 8.4, 11, 12, 0, 0.9, "w" }, { 12, 8.8, 6, 8, 0, 0.9, "d" }, { 12, 15.4, 15, 11, 0, 0.25, "w" }, { 12, 15.4, 3.6, 4.4, 0, R, "d" } },
	check = { { 8, 14, 9, 4, 45, 0.4, "w" }, { 14.6, 11.4, 15, 4, -45, 0.4, "w" } },
	close = { { 12, 12, 18, 4.4, 45, 0.5, "w" }, { 12, 12, 18, 4.4, -45, 0.5, "w" } },
	clock = { { 12, 12, 20, 20, 0, R, "w" }, { 12, 8.6, 2.6, 8, 0, 0.5, "d" }, { 14.6, 12.6, 7, 2.6, 20, 0.5, "d" } },
	block = { { 12, 12, 18, 18, 0, 0.2, "w" }, { 12, 12, 7.6, 7.6, 0, 0.14, "a" }, { 12, 12, 7.6, 7.6, 45, 0.14, "a" } },
	book = { { 12, 12, 17, 20, 0, 0.16, "w" }, { 5, 12, 3.4, 20, 0, 0.2, "d" }, { 13.6, 10.6, 6, 6, 45, 0.2, "a" } },
	shield = { { 12, 9, 17, 12, 0, 0.2, "w" }, { 12, 14, 12, 12, 45, 0.3, "w" }, { 12, 11, 7, 7, 0, 0.14, "a" }, { 12, 11, 7, 7, 45, 0.14, "a" } },
	sword = { { 14, 9.6, 5, 17, 45, 0.15, "w" }, { 8, 16, 4, 11, -45, 0.4, "a" }, { 5, 19, 4, 7, 45, 0.4, "d" } },
	plus = { { 12, 12, 16, 4.6, 0, 0.5, "w" }, { 12, 12, 4.6, 16, 0, 0.5, "w" } },
	left = { { 10.4, 8.6, 11, 4, -45, 0.5, "w" }, { 10.4, 15.4, 11, 4, 45, 0.5, "w" } },
	right = { { 13.6, 8.6, 11, 4, 45, 0.5, "w" }, { 13.6, 15.4, 11, 4, -45, 0.5, "w" } },
	grid = { { 7, 7, 8, 8, 0, 0.25, "w" }, { 17, 7, 8, 8, 0, 0.25, "w" }, { 7, 17, 8, 8, 0, 0.25, "w" }, { 17, 17, 8, 8, 0, 0.25, "a" } },
}
Icons.shapes = shapes

--[[ Dessine une icône.
	props : Size (UDim2), Position, AnchorPoint, Rotation, main, shade, accent (couleurs) ]]
function Icons.draw(parent, name, props)
	local holder = Instance.new("Frame")
	holder.Name = "Icon_" .. name
	holder.BackgroundTransparency = 1
	holder.Size = props.Size
	holder.Position = props.Position or UDim2.new()
	holder.AnchorPoint = props.AnchorPoint or Vector2.zero
	holder.ZIndex = props.ZIndex or 1
	holder.Rotation = props.Rotation or 0
	local colors = { w = props.main or Color3.new(1, 1, 1), d = props.shade or Color3.fromRGB(27, 32, 80), a = props.accent or Color3.fromRGB(255, 211, 77) }
	local function piece(shape, grow, color, order)
		local part = Instance.new("Frame")
		part.BorderSizePixel = 0
		part.AnchorPoint = Vector2.new(0.5, 0.5)
		part.Position = UDim2.fromScale(shape[1] / 24, shape[2] / 24)
		part.Size = UDim2.fromScale((shape[3] + grow) / 24, (shape[4] + grow) / 24)
		part.Rotation = shape[5]
		part.BackgroundColor3 = color
		part.ZIndex = order
		if shape[6] > 0 or grow > 0 then
			local corner = Instance.new("UICorner")
			corner.CornerRadius = UDim.new(math.max(shape[6], if grow > 0 then 0.2 else 0) / 2, 0)
			corner.Parent = part
		end
		part.Parent = holder
	end
	-- D'abord la silhouette noire, un peu plus grande : elle fait le contour dessiné au feutre.
	local list = shapes[name] or shapes.star
	for _, shape in ipairs(list) do
		piece(shape, 3, Color3.fromRGB(21, 18, 43), 1)
	end
	for index, shape in ipairs(list) do
		piece(shape, 0, colors[shape[7]], index + 1)
	end
	holder.Parent = parent
	return holder
end

return Icons
