import base64,io,unittest
from PIL import Image
from qwen_image import avatar_reference
class AvatarInput(unittest.TestCase):
    def test_prepared_snapshot_decodes_without_files_or_gpu(self):
        data=io.BytesIO();Image.new('RGB',(32,48),(50,90,120)).save(data,format='JPEG')
        image=avatar_reference('data:image/jpeg;base64,'+base64.b64encode(data.getvalue()).decode())
        self.assertEqual(image.size,(32,48));self.assertEqual(image.mode,'RGB');image.close()
    def test_invalid_reference_is_rejected_before_model_loading(self):
        for value in ['https://example/image.jpg','data:image/jpeg;base64,!!!','x'*1000001]:
            with self.assertRaises(Exception):avatar_reference(value)
        data=io.BytesIO();Image.new('RGB',(1296,16)).save(data,format='JPEG')
        with self.assertRaises(ValueError):avatar_reference('data:image/jpeg;base64,'+base64.b64encode(data.getvalue()).decode())

class SeparateGuestInputs(unittest.TestCase):
    def test_two_guests_decode_as_separate_inputs(self):
        from qwen_image import guest_references
        data=io.BytesIO();Image.new('RGB',(32,48),(50,90,120)).save(data,format='JPEG')
        encoded='data:image/jpeg;base64,'+base64.b64encode(data.getvalue()).decode()
        images=guest_references({'reference':encoded,'referenceImages':[encoded,encoded]})
        self.assertEqual(len(images),2)
        for image in images:self.assertEqual(image.size,(32,48));image.close()
    def test_invalid_guests_fail_before_loading_models(self):
        from qwen_image import guest_references
        for request in [{'referenceImages':['x']},{'reference':'x','referenceImages':['x']*3},{'reference':'x','referenceImages':['file:///private']},{'reference':'x','qwenReference':'sheet','referenceImages':['x']}]:
            with self.assertRaises(Exception):guest_references(request)

if __name__=='__main__':unittest.main()
