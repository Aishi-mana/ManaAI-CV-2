from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

from singing_story import performance_direction, focus_position
from singing_chiaki import directed_delivery
from singing_score import delivery_plan


class PerformanceReading(TestCase):
    def setUp(self):
        self.score=[dict(lyrics='We return',notes=[[60,400],[62,400],[64,600]]) for _ in range(2)]
        self.lines=[(row['lyrics'],row['notes'],[19,18,12],'warm') for row in self.score]
        self.diction=SimpleNamespace(dictionary={'we':('W','IY'),'return':('R','IH','T','ER','N')},
                                     stress={'return':(3,)})
        self.response=dict(story='A journey home.',meaning='A place to belong.',
                           lines=[dict(id=1,emotion='uncertainty',focus='we',subtext='Who is coming?'),
                                  dict(id=2,emotion='relief',focus='return',subtext='Home again.')])

    def test_both_renderers_use_line_specific_subtext(self):
        with patch('singing_story.ask_writer',return_value=self.response):
            reading=performance_direction({'seed':1},self.score,{})
        self.assertEqual(focus_position('We return',reading['lines'][1],self.diction),2)
        a,b=[directed_delivery(self.lines,i,self.diction,{},reading) for i in range(2)]
        self.assertLess(a['peak'],b['peak'])
        self.assertGreater(a['release'],b['release'])
        plans=delivery_plan([dict(row,_reading=d) for row,d in zip(self.score,reading['lines'])],self.diction)
        self.assertEqual([p['focusSyllable'] for p in plans],[1,3])
        self.assertNotIn('_reading',self.score[0])

    def test_invalid_directions_and_unavailable_writer_fall_back(self):
        for field,value in [('focus','invented'),('id',2),('emotion','scream'),('subtext',None)]:
            bad=dict(self.response,lines=[dict(self.response['lines'][0],**{field:value}),self.response['lines'][1]])
            with patch('singing_story.ask_writer',return_value=bad):
                self.assertIsNone(performance_direction({},self.score,{}))
        with patch('singing_story.ask_writer',side_effect=TimeoutError):
            self.assertIsNone(performance_direction({},self.score,{}))
