-- Prioriza podcasts em Inglês Americano sem anúncios dinâmicos no topo de A1 e A2
UPDATE core_curriculum.podcasts SET order_index = 1 WHERE lower(title) LIKE '%voa learning english%';
UPDATE core_curriculum.podcasts SET order_index = 2 WHERE lower(title) LIKE '%words and their stories%';
UPDATE core_curriculum.podcasts SET order_index = 3 WHERE lower(title) LIKE '%bbc learning easy english%';
UPDATE core_curriculum.podcasts SET order_index = 4 WHERE lower(title) LIKE '%speak english now%';
UPDATE core_curriculum.podcasts SET order_index = 5 WHERE lower(title) LIKE '%6 minute english%';
