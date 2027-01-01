-- Exporte l'arbre de l'interface en JSON, pour le dessiner hors de Studio et contrôler la mise en page.
local serde = require("@lune/serde")
local dump = require("./dump")

local function color(c)
	return string.format("#%02x%02x%02x", math.round(c.R * 255), math.round(c.G * 255), math.round(c.B * 255))
end
local function dim2(v)
	return { v.X.Scale, v.X.Offset, v.Y.Scale, v.Y.Offset }
end
local function dim(v)
	return { v.Scale, v.Offset }
end

local models = {}
local function node(item)
	local out = { class = item.ClassName, name = item.Name, children = {} }
	if item:IsA("GuiObject") then
		if not item.Visible then
			return nil
		end
		out.size, out.pos, out.anchor = dim2(item.Size), dim2(item.Position), { item.AnchorPoint.X, item.AnchorPoint.Y }
		out.bg, out.bgt, out.rot, out.z, out.order = color(item.BackgroundColor3), item.BackgroundTransparency, item.Rotation, item.ZIndex, item.LayoutOrder
		out.clip, out.auto = item.ClipsDescendants, item.AutomaticSize.Name
	end
	if item:IsA("TextLabel") or item:IsA("TextButton") or item:IsA("TextBox") then
		out.text, out.ts, out.tc, out.tt = item.Text, item.TextSize, color(item.TextColor3), item.TextTransparency
		if item:IsA("TextBox") and item.Text == "" then
			out.text = item.PlaceholderText
		end
		out.tx, out.ty, out.wrap = item.TextXAlignment.Name, item.TextYAlignment.Name, item.TextWrapped
		out.title = string.find(item.FontFace.Family, "LuckiestGuy") ~= nil
		out.weight = item.FontFace.Weight.Name
	end
	if item:IsA("ViewportFrame") then
		local camera = item:FindFirstChildOfClass("Camera")
		local model = item:FindFirstChildOfClass("Model")
		if camera and model then
			table.insert(models, { parts = dump.parts(model), cam = { camera.CFrame:GetComponents() }, fov = camera.FieldOfView })
			out.model = #models
		end
		return out
	end
	for _, child in ipairs(item:GetChildren()) do
		local class = child.ClassName
		if class == "UICorner" then
			out.corner = dim(child.CornerRadius)
		elseif class == "UIStroke" then
			out.stroke = { color(child.Color), child.Thickness, child.Transparency, child.ApplyStrokeMode.Name }
		elseif class == "UIScale" then
			out.scale = child.Scale
		elseif class == "UIPadding" then
			out.pad = { dim(child.PaddingLeft), dim(child.PaddingTop), dim(child.PaddingRight), dim(child.PaddingBottom) }
		elseif class == "UIGradient" then
			local stops = {}
			for _, key in ipairs(child.Color.Keypoints) do
				table.insert(stops, { key.Time, color(key.Value) })
			end
			local fade = {}
			for _, key in ipairs(child.Transparency.Keypoints) do
				table.insert(fade, { key.Time, key.Value })
			end
			out.gradient = { rot = child.Rotation, stops = stops, fade = fade }
		elseif class == "UIListLayout" then
			out.list = { dir = child.FillDirection.Name, gap = dim(child.Padding), h = child.HorizontalAlignment.Name, v = child.VerticalAlignment.Name }
		elseif class == "UIGridLayout" then
			out.grid = { cell = dim2(child.CellSize), gap = dim2(child.CellPadding), h = child.HorizontalAlignment.Name, v = child.VerticalAlignment.Name }
		elseif child:IsA("GuiObject") then
			local exported = node(child)
			if exported then
				table.insert(out.children, exported)
			end
		end
	end
	return out
end

return function(gui, viewport)
	models = {}
	local root = { class = "Screen", children = {} }
	for _, child in ipairs(gui:GetChildren()) do
		if child:IsA("GuiObject") then
			local exported = node(child)
			if exported then
				table.insert(root.children, exported)
			end
		end
	end
	return serde.encode("json", { w = viewport.X, h = viewport.Y, root = root, models = models })
end
