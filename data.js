// Scores are approximate relative indexes (not lab results). Edit freely.
const rows=(keys,t)=>t.trim().split('\n').map(l=>Object.fromEntries(l.split('|').map((v,i)=>[keys[i],isNaN(v)?v:+v])));
const DB={
cpu:rows(['name','socket','cores','threads','boost','tdp','price','single','multi','gaming'],`
Ryzen 5 7600|AM5|6|12|5.1|65|200|82|46|78
Ryzen 7 7800X3D|AM5|8|16|5.0|120|390|80|58|95
Ryzen 7 9800X3D|AM5|8|16|5.2|120|480|90|70|100
Ryzen 9 9950X|AM5|16|32|5.7|170|550|95|100|86
Ryzen 5 5600|AM4|6|12|4.4|65|130|64|36|62
Core i5-14600K|LGA1700|14|20|5.3|181|260|86|66|80
Core i9-14900K|LGA1700|24|32|6.0|253|440|93|92|88
Core Ultra 7 265K|LGA1851|20|20|5.5|250|310|96|90|79
Core Ultra 9 285K|LGA1851|24|24|5.7|250|560|100|99|82`),
gpu:rows(['name','vram','tdp','length','price','raster','rt'],`
RTX 4060|8|115|245|299|30|24
RTX 5060 Ti 16GB|16|180|260|429|42|36
RTX 5070|12|250|270|549|55|49
RTX 5070 Ti|16|300|300|749|68|63
RTX 5080|16|360|304|999|78|74
RTX 4090|24|450|336|1599|87|84
RTX 5090|32|575|340|1999|100|100
RX 7600|8|165|240|269|29|17
RX 9060 XT 16GB|16|160|270|349|42|32
RX 9070 XT|16|304|320|599|66|53
RX 7900 XTX|24|355|330|899|72|46
Arc B580|12|190|272|249|31|24`),
board:rows(['name','socket','ram','form','price'],`
B650 ATX|AM5|DDR5|ATX|180
B650 mATX|AM5|DDR5|mATX|130
X870E ATX|AM5|DDR5|ATX|400
B550 ATX|AM4|DDR4|ATX|120
B760 mATX DDR4|LGA1700|DDR4|mATX|120
Z790 ATX|LGA1700|DDR5|ATX|230
Z890 ATX|LGA1851|DDR5|ATX|260`),
ram:rows(['name','type','price'],`
16GB DDR4-3200|DDR4|60
32GB DDR4-3600|DDR4|110
32GB DDR5-6000|DDR5|180
64GB DDR5-6000|DDR5|350`),
cooler:rows(['name','rating','price'],`
Stock-class air|65|20
Single tower air|180|40
Dual tower air|250|100
360mm AIO|320|150`),
psu:rows(['name','watts','price'],`
550W Gold|550|70
750W Gold|750|100
850W Gold|850|120
1000W Platinum|1000|200`),
case:rows(['name','fits','maxgpu','price'],`
Compact mATX case|mATX|300|70
Mid tower|ATX|360|100
Full tower|ATX|420|180`)};
