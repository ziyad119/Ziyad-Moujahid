-- Exporte des pièces 3D en JSON pour l'aperçu hors de Studio.
local dump = {}

local function c3(c)
	return { c.R, c.G, c.B }
end

function dump.parts(root, offset)
	local out = {}
	for _, part in ipairs(root:GetDescendants()) do
		if part:IsA("BasePart") and part.Transparency < 0.98 then
			local cf = part.CFrame
			if offset then
				cf = offset * cf
			end
			local shape = "Block"
			if part.ClassName == "Part" then
				shape = part.Shape.Name
			elseif part.ClassName == "WedgePart" then
				shape = "Wedge"
			elseif part.ClassName == "CornerWedgePart" then
				shape = "CornerWedge"
			end
			if part:FindFirstChildOfClass("SpecialMesh") then
				shape = "Egg"
			end
			table.insert(out, {
				s = shape,
				z = { part.Size.X, part.Size.Y, part.Size.Z },
				c = { cf:GetComponents() },
				k = c3(part.Color),
				m = part.Material.Name,
				t = part.Transparency,
			})
		end
	end
	return out
end

return dump
