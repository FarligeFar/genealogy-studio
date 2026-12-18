/**
 * Synthetic GEDCOM 5.5.1 fixture for unit and integration tests.
 * Never use real family data from `data/` in tests.
 */
export const SYNTHETIC_GEDCOM = `\uFEFF0 HEAD
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
1 SOUR MYHERITAGE
2 NAME MyHeritage Family Tree Builder
1 DATE 18 DEC 2026
0 @I1@ INDI
1 NAME Søren /Lindbæk/
2 GIVN Søren
2 SURN Lindbæk
1 SEX M
1 BIRT
2 DATE 10 MAY 1880
2 PLAC Rødovre, København
1 DEAT
2 DATE ABT 1955
2 PLAC København
1 NOTE Første linje af note
2 CONT Anden linje
2 CONC  fortsat
1 OBJE
2 FILE C:\\photos\\soren.jpg
2 FORM jpg
2 _PRIM Y
2 _ALBUM Gamle Billeder
1 FAMS @F1@
0 @I2@ INDI
1 NAME Anna /Møller/
2 _MARNM Lindbæk
1 SEX F
1 BIRT
2 DATE BET 1882 AND 1884
2 PLAC rødovre, københavn
1 DEAT
2 DATE 01 JAN 1960
1 FAMS @F1@
0 @I3@ INDI
1 NAME Freja /Lindbæk/
1 SEX F
1 BIRT
2 DATE 15 AUG 1995
2 PLAC Århus
1 RESI
2 EMAIL freja@@example.dk
1 OBJE
2 FILE C:\\photos\\freja.jpg
2 FORM jpg
1 FAMC @F1@
0 @I4@ INDI
1 NAME Erik /Vestergaard/
1 SEX M
1 BIRT
2 DATE 1910
1 DEAT
2 DATE 1905
0 @I5@ INDI
1 NAME Erik /Vestergaard/
1 SEX M
1 BIRT
2 DATE 1910
1 DEAT
2 DATE 1980
1 BURI
2 DATE 1980
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
1 MARR
2 DATE FROM 1905 TO 1906
2 PLAC København
1 SOUR @S1@
2 PAGE s. 42
0 @S1@ SOUR
1 TITL Kirkebog for Rødovre Sogn
1 AUTH Landsarkivet
0 @N1@ NOTE Top-level note med æøå
0 TRLR
`;
