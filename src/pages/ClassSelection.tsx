// @ts-nocheck
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ArrowRight, GraduationCap, MapPin, School } from 'lucide-react';
import Logo from '@/components/ui/Logo';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface Country {
  id: string;
  name: string;
}

interface University {
  id: string;
  name: string;
}

interface ClassOption {
  id: string;
  course_name: string;
  course_year: number;
  semester: number;
  course_group: string;
}

const ClassSelection = () => {
  const { user, loading: authLoading } = useAuth();
  const [countries, setCountries] = useState<Country[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedUniversity, setSelectedUniversity] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }
    if (user) {
      void loadCountries();
    }
  }, [user, authLoading, navigate]);

  const loadCountries = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('countries')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setCountries(data || []);
    } catch (error) {
      console.error('Error loading countries:', error);
      toast({
        title: 'Error',
        description: 'Failed to load countries. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const loadUniversities = async (countryId: string) => {
    setSelectedUniversity('');
    setSelectedClass('');
    setClasses([]);

    const { data, error } = await supabase
      .from('universities')
      .select('id, name')
      .eq('country_id', countryId)
      .order('name');

    if (error) {
      toast({ title: 'Error', description: 'Failed to load universities.', variant: 'destructive' });
      return;
    }
    setUniversities(data || []);
  };

  const loadClasses = async (universityId: string) => {
    setSelectedClass('');

    const { data, error } = await supabase
      .from('classes')
      .select('id, course_name, course_year, semester, course_group')
      .eq('university_id', universityId)
      .order('course_name');

    if (error) {
      // Fallback to legacy table if current schema differs
      const { data: legacyData, error: legacyError } = await supabase
        .from('classes_old')
        .select('id, course_name, course_year, semester, course_group')
        .eq('university_id', universityId)
        .order('course_name');

      if (legacyError) {
        toast({ title: 'Error', description: 'Failed to load classes.', variant: 'destructive' });
        return;
      }
      setClasses(legacyData || []);
      return;
    }
    setClasses(data || []);
  };

  const handleCountryChange = (countryId: string) => {
    setSelectedCountry(countryId);
    void loadUniversities(countryId);
  };

  const handleUniversityChange = (universityId: string) => {
    setSelectedUniversity(universityId);
    void loadClasses(universityId);
  };

  const handleContinue = () => {
    if (!selectedClass) {
      toast({
        title: 'Select a class',
        description: 'Please choose your class to continue.',
        variant: 'destructive',
      });
      return;
    }
    navigate(`/application?classId=${selectedClass}`);
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-dvh bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center safe-area-padding">
        <LoadingSpinner message="Loading class options..." />
      </div>
    );
  }

  const selectedClassDetails = classes.find((c) => c.id === selectedClass);

  return (
    <div className="min-h-dvh bg-gradient-to-br from-blue-50 to-indigo-100 p-4 safe-area-padding">
      <div className="max-w-lg mx-auto pt-4 pb-8">
        <div className="text-center mb-8">
          <Logo className="h-16 w-16 mx-auto mb-4" />
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Join Your Class</h1>
          <p className="text-gray-600 text-sm sm:text-base">
            Select your country, university, and class to apply
          </p>
        </div>

        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <GraduationCap className="h-5 w-5 text-primary" />
              Class Selection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4" /> Country
              </label>
              <Select value={selectedCountry} onValueChange={handleCountryChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select your country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.id} value={country.id}>
                      {country.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedCountry && (
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <School className="h-4 w-4" /> University
                </label>
                <Select value={selectedUniversity} onValueChange={handleUniversityChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select your university" />
                  </SelectTrigger>
                  <SelectContent>
                    {universities.map((uni) => (
                      <SelectItem key={uni.id} value={uni.id}>
                        {uni.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {selectedUniversity && (
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <GraduationCap className="h-4 w-4" /> Class / Course
                </label>
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select your class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((cls) => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {cls.course_name} — Year {cls.course_year}, Sem {cls.semester}
                        {cls.course_group ? ` (${cls.course_group})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {selectedClassDetails && (
              <div className="rounded-lg bg-blue-50 border border-blue-100 p-4 text-sm">
                <p className="font-medium text-blue-900">{selectedClassDetails.course_name}</p>
                <p className="text-blue-700">
                  Year {selectedClassDetails.course_year} · Semester {selectedClassDetails.semester}
                </p>
              </div>
            )}

            <Button
              onClick={handleContinue}
              disabled={!selectedClass}
              className="w-full"
              size="lg"
            >
              Continue to Application
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ClassSelection;
