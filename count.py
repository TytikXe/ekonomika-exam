import io, re, json
p = r"C:\MainMalbara\Бгуир\Экзы\Экт\data.js"
t = io.open(p, encoding="utf-8").read()
print("questions:", t.count("question:"))
print("cards:", t.count("concept:"))
print("topics:", t.count("            id: "))
print("markers:", t.count("MARKER"))
